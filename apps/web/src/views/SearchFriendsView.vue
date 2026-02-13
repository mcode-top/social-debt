<template>
  <q-page class="q-pa-md q-gutter-md">
    <q-card flat class="surface-card">
      <q-card-section>
        <div class="text-subtitle1 text-weight-bold">搜索好友</div>
        <div class="text-caption text-grey-7">按 UID 或昵称搜索，添加后可发起积分往来。</div>
      </q-card-section>

      <q-card-section>
        <q-input v-model.trim="keyword" outlined dense clearable placeholder="输入 UID 或昵称" @keyup.enter="onSearch">
          <template #append>
            <q-btn flat round icon="search" @click="onSearch" :loading="loading" />
          </template>
        </q-input>
      </q-card-section>

      <q-separator />

      <q-list separator>
        <q-item v-for="item in users" :key="item.uid">
          <q-item-section avatar>
            <UserAvatar :src="item.avatar_url" :name="item.nickname" size="44px" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ item.nickname }}</q-item-label>
            <q-item-label caption>{{ item.uid }}</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-btn
              color="primary"
              unelevated
              size="sm"
              label="添加"
              @click="onAddFriend(item.uid, item.nickname)"
              :loading="addingUid === item.uid"
            />
          </q-item-section>
        </q-item>
      </q-list>

      <q-card-section v-if="!users.length && searched" class="text-center text-grey-7 q-py-lg">
        没有找到可添加的用户。
      </q-card-section>
    </q-card>

    <q-banner v-if="error" rounded class="bg-red-1 text-red-9">
      {{ error }}
    </q-banner>
  </q-page>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar';
import { ref } from 'vue';
import { addFriend, searchFriends, type SearchUser } from '../api/friends';
import UserAvatar from '../components/UserAvatar.vue';

const $q = useQuasar();

const keyword = ref('');
const users = ref<SearchUser[]>([]);
const loading = ref(false);
const searched = ref(false);
const error = ref('');
const addingUid = ref('');

async function onSearch() {
  if (!keyword.value.trim()) {
    users.value = [];
    searched.value = false;
    return;
  }

  loading.value = true;
  error.value = '';

  try {
    const result = await searchFriends(keyword.value);
    users.value = result.data.users;
    searched.value = true;
  } catch (err) {
    error.value = (err as Error).message;
  } finally {
    loading.value = false;
  }
}

async function onAddFriend(uid: string, nickname: string) {
  addingUid.value = uid;
  error.value = '';

  try {
    await addFriend({ friend_uid: uid });
    users.value = users.value.filter((item) => item.uid !== uid);
    $q.notify({ type: 'positive', message: `已添加 ${nickname}` });
  } catch (err) {
    error.value = (err as Error).message;
  } finally {
    addingUid.value = '';
  }
}
</script>

