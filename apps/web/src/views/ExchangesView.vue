<template>
  <q-page class="q-pa-md q-gutter-md " style="overflow: auto; height: 100%;">
    <q-card flat class="surface-card">
      <q-card-section>
        <div class="text-subtitle1 text-weight-bold">发起积分请求</div>
        <div class="text-caption text-grey-7">支付和索取都不会立即生效，需对方确认。</div>
      </q-card-section>

      <q-card-section class="q-gutter-md">
        <q-select
          v-model="form.type"
          outlined
          dense
          emit-value
          map-options
          label="类型"
          :options="[
            { label: '支付积分', value: 'pay' },
            { label: '索取积分', value: 'claim' }
          ]"
        />
        <q-select
          v-model="form.to_uid"
          outlined
          dense
          emit-value
          map-options
          label="选择好友"
          :options="friendOptions"
        />
        <q-input v-model.number="form.amount" outlined dense type="number" min="1" label="积分数量" />
        <q-input v-model.trim="form.reason" outlined dense type="textarea" autogrow label="缘由" />

        <q-btn color="primary" unelevated class="full-width" label="下一步确认" @click="showConfirmPanel" />

        <q-banner v-if="confirmVisible" rounded class="bg-blue-1 text-blue-9">
          <div class="text-weight-medium q-mb-xs">请确认本次请求</div>
          <div>
            {{ form.type === 'pay' ? '支付' : '索取' }} {{ form.amount }} 积分，
            对象：{{ selectedFriendName }}，缘由：{{ form.reason }}
          </div>
          <template #action>
            <q-btn flat label="取消" @click="confirmVisible = false" />
            <q-btn color="primary" unelevated label="确认发起" :loading="creating" @click="submitRequest" />
          </template>
        </q-banner>
      </q-card-section>
    </q-card>

    <q-card flat class="surface-card">
      <q-card-section class="row items-center justify-between">
        <div>
          <div class="text-subtitle1 text-weight-bold">待我确认</div>
          <div class="text-caption text-grey-7">你收到的积分请求，确认后才会生效。</div>
        </div>
        <q-btn flat round icon="refresh" :loading="loadingPending" @click="loadPending" />
      </q-card-section>

      <q-separator />

      <q-list separator>
        <q-item v-for="item in pending" :key="item.id">
          <q-item-section avatar>
            <UserAvatar :src="item.counterparty.avatar_url" :name="item.counterparty.nickname" size="40px" />
          </q-item-section>
          <q-item-section>
            <q-item-label>
              {{ item.counterparty.nickname }}
              <span class="text-caption text-grey-7">（{{ item.counterparty.uid }}）</span>
            </q-item-label>
            <q-item-label caption>
              {{ typeLabel(item.type) }} {{ item.amount }} 积分 · {{ item.reason }}
            </q-item-label>
            <q-item-label caption>{{ formatDateTime(item.created_at) }}</q-item-label>
          </q-item-section>
          <q-item-section side class="q-gutter-sm">
            <q-btn color="positive" size="sm" unelevated label="确认" @click="onConfirm(item.id)" />
            <q-btn color="negative" size="sm" outline label="拒绝" @click="onReject(item.id)" />
          </q-item-section>
        </q-item>
      </q-list>

      <q-card-section v-if="!pending.length && !loadingPending" class="text-center text-grey-7">
        暂无待确认请求。
      </q-card-section>
    </q-card>

    <q-card flat class="surface-card">
      <q-card-section class="row items-center justify-between">
        <div class="text-subtitle1 text-weight-bold">积分往来记录</div>
        <q-select
          v-model="statusFilter"
          dense
          outlined
          emit-value
          map-options
          style="min-width: 120px"
          :options="statusOptions"
        />
      </q-card-section>

      <q-separator />

      <q-list separator>
        <q-item v-for="item in transactions" :key="item.id">
          <q-item-section avatar>
            <UserAvatar :src="item.counterparty.avatar_url" :name="item.counterparty.nickname" size="40px" />
          </q-item-section>
          <q-item-section>
            <q-item-label>
              {{ item.counterparty.nickname }}
              <span class="text-caption text-grey-7">{{ typeLabel(item.type) }} {{ item.amount }}</span>
            </q-item-label>
            <q-item-label caption>{{ item.reason }}</q-item-label>
            <q-item-label caption>{{ formatDateTime(item.created_at) }}</q-item-label>
          </q-item-section>
          <q-item-section side>
            <span class="status-chip" :class="statusClass(item.status)">
              {{ statusLabel(item.status) }}
            </span>
          </q-item-section>
        </q-item>
      </q-list>

      <q-card-section v-if="!transactions.length && !loadingTransactions" class="text-center text-grey-7">
        暂无往来记录。
      </q-card-section>
    </q-card>

    <q-banner v-if="error" rounded class="bg-red-1 text-red-9">
      {{ error }}
    </q-banner>
  </q-page>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar';
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { listFriends, type Friend } from '../api/friends';
import {
  claim,
  confirmTransaction,
  listPendingConfirmations,
  listTransactions,
  pay,
  rejectTransaction,
  type TransactionItem,
  type TransactionStatus,
  type TransactionType
} from '../api/transactions';
import UserAvatar from '../components/UserAvatar.vue';
import { formatDateTime, statusLabel, typeLabel } from '../utils/format';

const $q = useQuasar();

const error = ref('');
const creating = ref(false);
const loadingPending = ref(false);
const loadingTransactions = ref(false);

const friends = ref<Friend[]>([]);
const pending = ref<TransactionItem[]>([]);
const transactions = ref<TransactionItem[]>([]);

const statusFilter = ref<'all' | TransactionStatus>('all');

const form = reactive<{ type: TransactionType; to_uid: string; amount: number; reason: string }>({
  type: 'pay',
  to_uid: '',
  amount: 1,
  reason: ''
});

const confirmVisible = ref(false);

const friendOptions = computed(() =>
  friends.value.map((item) => ({
    label: `${item.nickname} (${item.uid})`,
    value: item.uid
  }))
);

const selectedFriendName = computed(
  () => friends.value.find((item) => item.uid === form.to_uid)?.nickname ?? form.to_uid
);

const statusOptions = [
  { label: '全部', value: 'all' },
  { label: '待确认', value: 'pending' },
  { label: '已确认', value: 'confirmed' },
  { label: '已拒绝', value: 'rejected' }
] as const;

function statusClass(status: TransactionStatus) {
  if (status === 'pending') {
    return 'status-pending';
  }

  if (status === 'confirmed') {
    return 'status-confirmed';
  }

  return 'status-rejected';
}

async function loadFriends() {
  const result = await listFriends();
  friends.value = result.data.friends;

  if (!form.to_uid && friends.value[0]) {
    form.to_uid = friends.value[0].uid;
  }
}

async function loadPending() {
  loadingPending.value = true;

  try {
    const result = await listPendingConfirmations();
    pending.value = result.data.transactions;
  } finally {
    loadingPending.value = false;
  }
}

async function loadTransactions() {
  loadingTransactions.value = true;

  try {
    const status = statusFilter.value === 'all' ? undefined : statusFilter.value;
    const result = await listTransactions({ page: 1, limit: 50, status });
    transactions.value = result.data.transactions;
  } finally {
    loadingTransactions.value = false;
  }
}

function showConfirmPanel() {
  if (!form.to_uid || !form.reason.trim() || form.amount <= 0) {
    $q.notify({ type: 'warning', message: '请完整填写信息后再确认' });
    return;
  }

  confirmVisible.value = true;
}

async function submitRequest() {
  creating.value = true;
  error.value = '';

  try {
    const payload = {
      to_uid: form.to_uid,
      amount: form.amount,
      reason: form.reason
    };

    if (form.type === 'pay') {
      await pay(payload);
    } else {
      await claim(payload);
    }

    confirmVisible.value = false;
    form.amount = 1;
    form.reason = '';
    await Promise.all([loadPending(), loadTransactions()]);
    $q.notify({ type: 'positive', message: '请求已发起，等待对方确认' });
  } catch (err) {
    error.value = (err as Error).message;
  } finally {
    creating.value = false;
  }
}

function onConfirm(id: number) {
  $q.dialog({
    title: '确认请求',
    message: '确认后将正式计入双方积分。',
    prompt: {
      model: '',
      type: 'text',
      label: '备注（可选）'
    },
    cancel: true,
    persistent: true
  }).onOk(async (note: string) => {
    try {
      await confirmTransaction(id, note || undefined);
      await Promise.all([loadPending(), loadTransactions()]);
      $q.notify({ type: 'positive', message: '已确认' });
    } catch (err) {
      error.value = (err as Error).message;
    }
  });
}

function onReject(id: number) {
  $q.dialog({
    title: '拒绝请求',
    message: '你可以填写拒绝原因。',
    prompt: {
      model: '',
      type: 'text',
      label: '拒绝原因（可选）'
    },
    cancel: true,
    persistent: true
  }).onOk(async (note: string) => {
    try {
      await rejectTransaction(id, note || undefined);
      await Promise.all([loadPending(), loadTransactions()]);
      $q.notify({ type: 'warning', message: '已拒绝' });
    } catch (err) {
      error.value = (err as Error).message;
    }
  });
}

watch(statusFilter, () => {
  void loadTransactions();
});

onMounted(async () => {
  try {
    await loadFriends();
    await Promise.all([loadPending(), loadTransactions()]);
  } catch (err) {
    error.value = (err as Error).message;
  }
});
</script>

