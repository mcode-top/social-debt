<template>
  <q-page class="q-pa-md q-gutter-md">
    <q-btn flat dense icon="arrow_back" label="返回消息" @click="goMessages" />

    <q-card flat class="surface-card">
      <q-card-section class="row items-center q-col-gutter-sm">
        <div class="col-auto">
          <UserAvatar :src="profile.avatar_url" :name="profile.nickname" size="56px" />
        </div>
        <div class="col">
          <div class="text-subtitle1 text-weight-bold">{{ profile.nickname }}</div>
          <div class="text-caption text-grey-7">{{ profile.uid }}</div>
          <div class="text-caption text-grey-7">我发起待确认：{{ profile.pending_count }} 条</div>
        </div>
      </q-card-section>

      <q-separator />

      <q-card-section class="row q-col-gutter-md">
        <div class="col-6">
          <div class="text-caption text-grey-7">当前余额</div>
          <div :class="profile.balance >= 0 ? 'amount-positive' : 'amount-negative'">
            {{ formatSigned(profile.balance) }}
          </div>
        </div>
        <div class="col-6">
          <div class="text-caption text-grey-7">累计次数</div>
          <div class="text-body1 text-weight-medium">{{ profile.transaction_count }}</div>
        </div>
        <div class="col-6">
          <div class="text-caption text-grey-7">我支付给TA</div>
          <div class="text-body1">{{ profile.total_paid }}</div>
        </div>
        <div class="col-6">
          <div class="text-caption text-grey-7">我向TA索取</div>
          <div class="text-body1">{{ profile.total_claimed }}</div>
        </div>
      </q-card-section>
    </q-card>

    <q-card flat class="surface-card">
      <q-card-section class="row items-center justify-between">
        <div class="text-subtitle1 text-weight-bold">往来明细</div>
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
          <q-item-section>
            <q-item-label>
              {{ typeLabel(item.type) }} {{ item.amount }}
              <span class="text-caption text-grey-7"> · {{ item.reason }}</span>
            </q-item-label>
            <q-item-label caption>{{ formatDateTime(item.created_at) }}</q-item-label>
            <q-item-label v-if="item.decision_note" caption>备注：{{ item.decision_note }}</q-item-label>
          </q-item-section>
          <q-item-section side>
            <span class="status-chip" :class="statusClass(item.status)">
              {{ statusLabel(item.status) }}
            </span>
          </q-item-section>
        </q-item>
      </q-list>

      <q-card-section v-if="!transactions.length && !loading" class="text-center text-grey-7">
        暂无记录。
      </q-card-section>
    </q-card>

    <q-banner v-if="error" rounded class="bg-red-1 text-red-9">
      {{ error }}
    </q-banner>
  </q-page>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useRouter } from 'vue-router';
import { getFriendSettlement, type FriendSettlement } from '../api/settlement';
import {
  listTransactionsByUid,
  type TransactionItem,
  type TransactionStatus
} from '../api/transactions';
import UserAvatar from '../components/UserAvatar.vue';
import { formatDateTime, formatSigned, statusLabel, typeLabel } from '../utils/format';

const route = useRoute();
const router = useRouter();

const error = ref('');
const loading = ref(false);
const transactions = ref<TransactionItem[]>([]);
const statusFilter = ref<'all' | TransactionStatus>('all');

const profile = reactive<FriendSettlement>({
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

function goMessages() {
  const uid = route.params.uid as string;
  void router.push(`/friends/${uid}`);
}

async function loadDetail() {
  const uid = route.params.uid as string;
  loading.value = true;
  error.value = '';

  try {
    const status = statusFilter.value === 'all' ? undefined : statusFilter.value;
    const [summaryRes, listRes] = await Promise.all([
      getFriendSettlement(uid),
      listTransactionsByUid(uid, status)
    ]);

    Object.assign(profile, summaryRes.data);
    transactions.value = listRes.data.transactions;
  } catch (err) {
    error.value = (err as Error).message;
  } finally {
    loading.value = false;
  }
}

watch(statusFilter, () => {
  void loadDetail();
});

watch(
  () => route.params.uid,
  () => {
    void loadDetail();
  }
);

onMounted(() => {
  void loadDetail();
});
</script>
