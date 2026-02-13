<template>
  <q-page class="q-pa-md q-gutter-md">
    <q-card flat class="surface-card">
      <q-card-section class="row items-center q-col-gutter-md">
        <div class="col-auto">
          <UserAvatar :src="authStore.avatarUrl" :name="authStore.nickname" size="64px" />
        </div>
        <div class="col">
          <div class="text-subtitle1 text-weight-bold">{{ authStore.nickname }}</div>
          <div class="text-caption text-grey-7">UID: {{ authStore.uid }}</div>
        </div>
      </q-card-section>
    </q-card>

    <q-card flat class="surface-card">
      <q-card-section>
        <div class="text-subtitle1 text-weight-bold">个人信息</div>
      </q-card-section>
      <q-card-section class="q-gutter-md">
        <q-input v-model.trim="form.nickname" outlined dense label="昵称" />
        <q-input v-model.trim="form.avatar_url" outlined dense label="头像 URL" />
        <q-btn color="primary" unelevated label="保存信息" :loading="saving" @click="onSave" />
      </q-card-section>
    </q-card>

    <q-card flat class="surface-card">
      <q-card-section>
        <div class="text-subtitle1 text-weight-bold">我的积分统计</div>
      </q-card-section>
      <q-card-section class="row q-col-gutter-md">
        <div class="col-6">
          <div class="text-caption text-grey-7">净积分</div>
          <div :class="overall.net_balance >= 0 ? 'amount-positive' : 'amount-negative'">
            {{ formatSigned(overall.net_balance) }}
          </div>
        </div>
        <div class="col-6">
          <div class="text-caption text-grey-7">好友数</div>
          <div class="text-body1 text-weight-medium">{{ overall.friend_count }}</div>
        </div>
        <div class="col-6">
          <div class="text-caption text-grey-7">累计支付</div>
          <div>{{ overall.total_paid }}</div>
        </div>
        <div class="col-6">
          <div class="text-caption text-grey-7">累计索取</div>
          <div>{{ overall.total_claimed }}</div>
        </div>
        <div class="col-6">
          <div class="text-caption text-grey-7">待我确认</div>
          <div>{{ overall.pending_incoming }}</div>
        </div>
        <div class="col-6">
          <div class="text-caption text-grey-7">我发起待确认</div>
          <div>{{ overall.pending_outgoing }}</div>
        </div>
      </q-card-section>
    </q-card>

    <q-btn color="negative" outline label="退出登录" @click="logout" />

    <q-banner v-if="error" rounded class="bg-red-1 text-red-9">
      {{ error }}
    </q-banner>
  </q-page>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar';
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { me, updateProfile } from '../api/auth';
import { getOverallSettlement, type OverallSettlement } from '../api/settlement';
import UserAvatar from '../components/UserAvatar.vue';
import { useAuthStore } from '../stores/auth';
import { formatSigned } from '../utils/format';

const $q = useQuasar();
const router = useRouter();
const authStore = useAuthStore();

const saving = ref(false);
const error = ref('');

const form = reactive({
  nickname: authStore.nickname,
  avatar_url: authStore.avatarUrl
});

const overall = reactive<OverallSettlement>({
  total_paid: 0,
  total_claimed: 0,
  net_balance: 0,
  friend_count: 0,
  active_friend_count: 0,
  pending_outgoing: 0,
  pending_incoming: 0
});

async function loadProfile() {
  error.value = '';

  try {
    const [profileRes, overallRes] = await Promise.all([me(), getOverallSettlement()]);
    authStore.setProfile(profileRes.data);
    form.nickname = profileRes.data.nickname;
    form.avatar_url = profileRes.data.avatar_url ?? '';
    Object.assign(overall, overallRes.data);
  } catch (err) {
    error.value = (err as Error).message;
  }
}

async function onSave() {
  saving.value = true;
  error.value = '';

  try {
    const result = await updateProfile({
      nickname: form.nickname,
      avatar_url: form.avatar_url || undefined
    });

    authStore.setProfile(result.data);
    $q.notify({ type: 'positive', message: '个人信息已更新' });
  } catch (err) {
    error.value = (err as Error).message;
  } finally {
    saving.value = false;
  }
}

function logout() {
  authStore.logout();
  void router.push('/login');
}

onMounted(() => {
  void loadProfile();
});
</script>

