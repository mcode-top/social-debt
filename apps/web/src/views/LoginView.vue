<template>
  <div class="column items-center justify-center q-pa-md" style="min-height: 100dvh;">
    <q-card class="surface-card full-width" style="max-width: 440px;">
      <q-card-section>
        <div class="text-h6 text-weight-bold">人情债管理</div>
        <div class="text-caption text-grey-7 q-mt-xs">安全版：支付和索取都需要对方确认</div>
      </q-card-section>

      <q-separator />

      <q-card-section>
        <q-tabs v-model="mode" no-caps active-color="primary" indicator-color="primary" class="q-mb-md">
          <q-tab name="register" label="注册" />
          <q-tab name="login" label="登录" />
        </q-tabs>

        <q-form v-if="mode === 'register'" class="q-gutter-md" @submit.prevent="onRegister">
          <q-input v-model.trim="registerForm.nickname" label="昵称" outlined dense />
          <q-input v-model.trim="registerForm.avatar_url" label="头像 URL（可选）" outlined dense />
          <q-input
            v-model="registerForm.password"
            type="password"
            label="密码（至少6位）"
            outlined
            dense
          />
          <q-btn color="primary" unelevated class="full-width" :loading="loading" label="创建账号" type="submit" />
        </q-form>

        <q-form v-else class="q-gutter-md" @submit.prevent="onLogin">
          <q-input
            v-model.trim="loginForm.identifier"
            label="UID 或昵称"
            outlined
            dense
            hint="支持使用 UID 或昵称登录"
          />
          <q-input v-model="loginForm.password" type="password" label="密码" outlined dense />
          <q-btn color="primary" unelevated class="full-width" :loading="loading" label="登录" type="submit" />
        </q-form>

        <q-banner v-if="error" inline-actions rounded class="bg-red-1 text-red-9 q-mt-md">
          {{ error }}
        </q-banner>
        <q-banner v-if="tip" inline-actions rounded class="bg-green-1 text-green-9 q-mt-md">
          {{ tip }}
        </q-banner>
      </q-card-section>
    </q-card>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { login, register } from '../api/auth';
import { useAuthStore } from '../stores/auth';

type Mode = 'register' | 'login';

const router = useRouter();
const authStore = useAuthStore();

const mode = ref<Mode>('register');
const loading = ref(false);
const error = ref('');
const tip = ref('');

const registerForm = reactive({
  nickname: '',
  avatar_url: '',
  password: ''
});

const loginForm = reactive({
  identifier: '',
  password: ''
});

async function onRegister() {
  loading.value = true;
  error.value = '';
  tip.value = '';

  try {
    const result = await register({
      nickname: registerForm.nickname,
      password: registerForm.password,
      avatar_url: registerForm.avatar_url || undefined
    });

    authStore.setSession(result.data);
    tip.value = `注册成功，UID：${result.data.uid}`;
    await router.push('/friends');
  } catch (err) {
    error.value = (err as Error).message;
  } finally {
    loading.value = false;
  }
}

async function onLogin() {
  loading.value = true;
  error.value = '';
  tip.value = '';

  try {
    const result = await login({
      identifier: loginForm.identifier,
      password: loginForm.password
    });

    authStore.setSession(result.data);
    await router.push('/friends');
  } catch (err) {
    error.value = (err as Error).message;
  } finally {
    loading.value = false;
  }
}
</script>
