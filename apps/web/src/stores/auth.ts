import { defineStore } from 'pinia';

interface AuthState {
  uid: string;
  nickname: string;
  avatarUrl: string;
  token: string;
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    uid: localStorage.getItem('uid') ?? '',
    nickname: localStorage.getItem('nickname') ?? '',
    avatarUrl: localStorage.getItem('avatar_url') ?? '',
    token: localStorage.getItem('token') ?? ''
  }),
  getters: {
    isLoggedIn: (state) => Boolean(state.token)
  },
  actions: {
    setSession(payload: { uid: string; nickname: string; avatar_url?: string | null; token: string }) {
      this.uid = payload.uid;
      this.nickname = payload.nickname;
      this.avatarUrl = payload.avatar_url ?? '';
      this.token = payload.token;
      localStorage.setItem('uid', payload.uid);
      localStorage.setItem('nickname', payload.nickname);
      localStorage.setItem('avatar_url', payload.avatar_url ?? '');
      localStorage.setItem('token', payload.token);
    },
    setProfile(payload: { uid: string; nickname: string; avatar_url: string | null }) {
      this.uid = payload.uid;
      this.nickname = payload.nickname;
      this.avatarUrl = payload.avatar_url ?? '';
      localStorage.setItem('uid', payload.uid);
      localStorage.setItem('nickname', payload.nickname);
      localStorage.setItem('avatar_url', payload.avatar_url ?? '');
    },
    logout() {
      this.uid = '';
      this.nickname = '';
      this.avatarUrl = '';
      this.token = '';
      localStorage.removeItem('uid');
      localStorage.removeItem('nickname');
      localStorage.removeItem('avatar_url');
      localStorage.removeItem('token');
    }
  }
});

