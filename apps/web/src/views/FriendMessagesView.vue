<template>
  <q-page class="friend-messages-page">
    <div class="message-shell q-pa-md">
      <q-card flat class="surface-card top-card">
      <q-card-section class="row items-center no-wrap q-col-gutter-sm">
        <div class="col-auto">
          <q-btn round flat class="q-pa-none" @click="goDetail" title="查看详细往来">
            <UserAvatar :src="friend.avatar_url" :name="friend.nickname" size="48px" />
          </q-btn>
        </div>
        <div class="col">
          <div class="text-subtitle1 text-weight-bold">{{ friend.nickname }}</div>
          <div class="text-caption text-grey-7">{{ friend.uid }}</div>
          <div class="text-caption text-grey-7">余额：{{ formatSigned(friend.balance) }}</div>
        </div>
        <div class="col-auto">
          <q-btn flat round icon="refresh" :loading="loading" @click="loadAll" />
        </div>
      </q-card-section>
      </q-card>

      <q-card flat class="surface-card messages-card">
        <q-card-section class="q-pa-sm messages-scroll">
        <div v-if="messages.length" class="q-gutter-sm">
          <div v-for="item in messages" :key="item.id">
            <q-chat-message
              :sent="item.sent"
              :name="item.name"
              :text="item.text"
              :stamp="item.stamp"
              :bg-color="item.sent ? 'primary' : 'grey-3'"
              :text-color="item.sent ? 'white' : 'dark'"
              :avatar="item.avatar || undefined"
            />
            <div v-if="item.canConfirm || item.canReject" class="row q-gutter-sm q-mt-xs" style="margin-left: 52px;">
              <q-badge color="orange-2" text-color="orange-10" label="待你处理" />
              <q-btn-group unelevated>
                <q-btn
                  v-if="item.canConfirm"
                  dense
                  size="sm"
                  color="positive"
                  label="确认"
                  @click="onConfirm(item.id)"
                />
                <q-btn
                  v-if="item.canReject"
                  dense
                  size="sm"
                  color="negative"
                  label="拒绝"
                  @click="onReject(item.id)"
                />
              </q-btn-group>
            </div>
          </div>
        </div>
        <div v-else class="text-center text-grey-7 q-py-xl">暂无往来消息</div>
        </q-card-section>
      </q-card>

      <q-card flat class="surface-card composer-card">
        <q-expansion-item
        v-model="composerExpanded"
        icon="edit_note"
        label="发起支付 / 索取（可折叠）"
        caption="像聊天一样发起，但需要对方确认"
        >
          <q-card-section class="q-gutter-md">
          <q-btn-toggle
            v-model="composer.type"
            toggle-color="primary"
            unelevated
            spread
            :options="[
              { label: '支付', value: 'pay' },
              { label: '索取', value: 'claim' }
            ]"
          />
          <q-input
            v-model.number="composer.amount"
            outlined
            dense
            type="number"
            min="1"
            label="积分数量"
          />
          <q-input
            v-model.trim="composer.reason"
            outlined
            dense
            autogrow
            type="textarea"
            label="缘由"
          />
          <q-btn color="primary" unelevated class="full-width" :loading="sending" label="发送请求" @click="onSend" />
          </q-card-section>
        </q-expansion-item>
      </q-card>

      <q-banner v-if="error" rounded class="bg-red-1 text-red-9 error-banner">
        {{ error }}
      </q-banner>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar';
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getFriendSettlement, type FriendSettlement } from '../api/settlement';
import {
  claim,
  confirmTransaction,
  listTransactionsByUid,
  pay,
  rejectTransaction,
  type TransactionItem,
  type TransactionType
} from '../api/transactions';
import UserAvatar from '../components/UserAvatar.vue';
import { useAuthStore } from '../stores/auth';
import { formatDateTime, formatSigned, statusLabel, typeLabel } from '../utils/format';

const $q = useQuasar();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const loading = ref(false);
const sending = ref(false);
const error = ref('');
const list = ref<TransactionItem[]>([]);
const composerExpanded = ref(false);

const friend = reactive<FriendSettlement>({
  uid: '',
  nickname: '',
  avatar_url: null,
  balance: 0,
  total_paid: 0,
  total_claimed: 0,
  pending_count: 0,
  transaction_count: 0,
  first_transaction_at: null,
  last_transaction_at: null
});

const composer = reactive<{ type: TransactionType; amount: number; reason: string }>({
  type: 'pay',
  amount: 1,
  reason: ''
});

const messages = computed(() =>
  list.value
    .slice()
    .reverse()
    .map((item) => {
      const sent = item.from_uid === authStore.uid;

      return {
        id: item.id,
        sent,
        name: sent ? '我' : friend.nickname || item.counterparty.nickname,
        avatar: sent ? authStore.avatarUrl : friend.avatar_url,
        text: [
          `${typeLabel(item.type)} ${item.amount} 积分`,
          `缘由：${item.reason}`,
          `状态：${statusLabel(item.status)}${item.decision_note ? `（${item.decision_note}）` : ''}`
        ],
        stamp: formatDateTime(item.created_at),
        canConfirm: item.can_confirm,
        canReject: item.can_reject
      };
    })
);

function goDetail() {
  const uid = route.params.uid as string;
  void router.push(`/friends/${uid}/detail`);
}

async function loadAll() {
  const uid = route.params.uid as string;
  loading.value = true;
  error.value = '';

  try {
    const [detailRes, listRes] = await Promise.all([getFriendSettlement(uid), listTransactionsByUid(uid)]);
    Object.assign(friend, detailRes.data);
    list.value = listRes.data.transactions;
  } catch (err) {
    error.value = (err as Error).message;
  } finally {
    loading.value = false;
  }
}

async function onSend() {
  const uid = route.params.uid as string;

  if (composer.amount <= 0 || !composer.reason.trim()) {
    $q.notify({ type: 'warning', message: '请填写有效的积分和缘由' });
    return;
  }

  sending.value = true;
  error.value = '';

  try {
    const payload = {
      to_uid: uid,
      amount: composer.amount,
      reason: composer.reason
    };

    if (composer.type === 'pay') {
      await pay(payload);
    } else {
      await claim(payload);
    }

    composer.amount = 1;
    composer.reason = '';
    await loadAll();
    $q.notify({ type: 'positive', message: '请求已发送，等待对方确认' });
  } catch (err) {
    error.value = (err as Error).message;
  } finally {
    sending.value = false;
  }
}

function onConfirm(id: number) {
  $q.dialog({
    title: '确认请求',
    message: '确认后将计入双方积分',
    cancel: true,
    persistent: true
  }).onOk(async () => {
    try {
      await confirmTransaction(id);
      await loadAll();
      $q.notify({ type: 'positive', message: '已确认' });
    } catch (err) {
      error.value = (err as Error).message;
    }
  });
}

function onReject(id: number) {
  $q.dialog({
    title: '拒绝请求',
    message: '确认拒绝该请求吗？',
    cancel: true,
    persistent: true
  }).onOk(async () => {
    try {
      await rejectTransaction(id);
      await loadAll();
      $q.notify({ type: 'warning', message: '已拒绝' });
    } catch (err) {
      error.value = (err as Error).message;
    }
  });
}

watch(
  () => route.params.uid,
  () => {
    void loadAll();
  }
);

onMounted(() => {
  void loadAll();
});
</script>

<style scoped>
.friend-messages-page {
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

.message-shell {
  height: 100%;
  min-height: 0;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto auto;
  gap: 12px;
  box-sizing: border-box;
}

.top-card {
  flex-shrink: 0;
}

.messages-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.messages-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  -webkit-overflow-scrolling: touch;
}

.composer-card {
  flex-shrink: 0;
}

.composer-card :deep(.q-expansion-item__content) {
  max-height: 40dvh;
  overflow-y: auto;
}

.error-banner {
  flex-shrink: 0;
}
</style>
