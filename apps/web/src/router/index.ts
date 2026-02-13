import { createRouter, createWebHistory } from 'vue-router';
import MainLayout from '../layouts/MainLayout.vue';
import ExchangesView from '../views/ExchangesView.vue';
import FriendDetailView from '../views/FriendDetailView.vue';
import FriendMessagesView from '../views/FriendMessagesView.vue';
import FriendsView from '../views/FriendsView.vue';
import LoginView from '../views/LoginView.vue';
import ProfileView from '../views/ProfileView.vue';
import SearchFriendsView from '../views/SearchFriendsView.vue';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: {
        public: true,
        title: '登录'
      }
    },
    {
      path: '/',
      component: MainLayout,
      children: [
        {
          path: '',
          redirect: '/friends'
        },
        {
          path: 'friends',
          name: 'friends',
          component: FriendsView,
          meta: { title: '好友列表' }
        },
        {
          path: 'friends/:uid',
          name: 'friend-messages',
          component: FriendMessagesView,
          meta: { title: '往来消息' }
        },
        {
          path: 'friends/:uid/detail',
          name: 'friend-detail',
          component: FriendDetailView,
          meta: { title: '往来详情' }
        },
        {
          path: 'search',
          name: 'search',
          component: SearchFriendsView,
          meta: { title: '搜索好友' }
        },
        {
          path: 'exchanges',
          name: 'exchanges',
          component: ExchangesView,
          meta: { title: '积分往来' }
        },
        {
          path: 'profile',
          name: 'profile',
          component: ProfileView,
          meta: { title: '个人信息' }
        }
      ]
    }
  ]
});

router.beforeEach((to) => {
  const token = localStorage.getItem('token');
  const isPublic = Boolean(to.meta.public);

  if (!token && !isPublic) {
    return { name: 'login' };
  }

  if (token && to.name === 'login') {
    return { name: 'friends' };
  }

  return true;
});
