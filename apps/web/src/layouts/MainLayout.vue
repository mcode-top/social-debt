<template>
  <q-layout view="lHh Lpr lFf" class="mobile-shell">
    <q-header class="bg-white text-dark" bordered>
      <q-toolbar>
        <q-toolbar-title class="text-weight-bold text-subtitle1">{{ pageTitle }}</q-toolbar-title>
      </q-toolbar>
    </q-header>

    <q-page-container style="height:100vh">
      <router-view  />
    </q-page-container>

    <q-footer class="bg-white text-grey-8" bordered>
      <q-tabs
        active-color="primary"
        indicator-color="primary"
        dense
        no-caps
        class="bottom-tabs text-grey-7"
      >
        <q-route-tab icon="group" label="好友" to="/friends" />
        <q-route-tab icon="person_search" label="搜索" to="/search" />
        <q-route-tab icon="sync_alt" label="往来" to="/exchanges" />
        <q-route-tab icon="account_circle" label="我的" to="/profile" />
      </q-tabs>
    </q-footer>
  </q-layout>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();

const pageTitle = computed(() => {
  const title = route.meta.title;
  return typeof title === 'string' ? title : 'Social Debt';
});
</script>
