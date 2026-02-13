<template>
  <q-page class="q-pa-md">
    <q-card flat class="surface-card q-pa-sm">
      <q-card-section class="row items-center justify-between">
        <div>
          <div class="text-subtitle1 text-weight-bold">我的好友</div>
          <div class="text-caption text-grey-7">点击好友查看积分往来和缘由</div>
        </div>
        <q-btn flat round icon="refresh" @click="loadFriends" :loading="loading" />
      </q-card-section>

      <q-separator />

      <q-list separator>
        <q-item v-for="friend in friends" :key="friend.uid" clickable @click="openFriend(friend.uid)">
          <q-item-section avatar>
            <UserAvatar :src="friend.avatar_url" :name="friend.nickname" size="44px" />
          </q-item-section>
          <q-item-section>
            <q-item-label class="row items-center q-gutter-xs">
              <span>{{ friend.nickname }}</span>
              <q-badge
                v-if="friend.pending_count > 0"
                color="negative"
                text-color="white"
                rounded
                :label="`待确认 ${friend.pending_count}`"
              />
            </q-item-label>
            <q-item-label caption>{{ friend.uid }}</q-item-label>
            <q-item-label caption>
              最近往来：{{ formatDateTime(friend.last_transaction_at) }}
            </q-item-label>
          </q-item-section>
          <q-item-section side>
            <div :class="friend.balance >= 0 ? 'amount-positive' : 'amount-negative'">
              {{ formatSigned(friend.balance) }}
            </div>
            <q-btn
              dense
              flat
              color="negative"
              icon="person_remove"
              @click.stop="onRemoveFriend(friend.uid, friend.nickname)"
            />
          </q-item-section>
        </q-item>
      </q-list>

      <q-card-section v-if="!friends.length && !loading" class="text-center text-grey-7 q-py-xl">
        还没有好友，去“搜索”页面添加吧。
      </q-card-section>
    </q-card>

    <q-banner v-if="error" rounded class="bg-red-1 text-red-9 q-mt-md">
      {{ error }}
    </q-banner>
  </q-page>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar';
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { listFriends, removeFriend, type Friend } from '../api/friends';
import UserAvatar from '../components/UserAvatar.vue';
import { formatDateTime, formatSigned } from '../utils/format';

const $q = useQuasar();
const router = useRouter();

const loading = ref(false);
const error = ref('');
const friends = ref<Friend[]>([]);

async function loadFriends() {
  loading.value = true;
  error.value = '';

  try {
    const result = await listFriends();
    friends.value = result.data.friends;
  } catch (err) {
    error.value = (err as Error).message;
  } finally {
    loading.value = false;
  }
}

function openFriend(uid: string) {
  void router.push(`/friends/${uid}`);
}

function onRemoveFriend(uid: string, nickname: string) {
  $q.dialog({
    title: '确认删除',
    message: `确认移除好友 ${nickname} 吗？`,
    cancel: true,
    persistent: true
  }).onOk(async () => {
    loading.value = true;
    error.value = '';

    try {
      await removeFriend(uid);
      await loadFriends();
      $q.notify({ type: 'positive', message: '好友已移除' });
    } catch (err) {
      error.value = (err as Error).message;
    } finally {
      loading.value = false;
    }
  });
}

onMounted(() => {
  void loadFriends();
});
</script>
