<template>
  <q-avatar :size="size" color="indigo-1" text-color="indigo-8">
    <img v-if="src" :src="src" alt="avatar" />
    <span v-else>{{ initials(name) }}</span>
  </q-avatar>
</template>

<script setup lang="ts">
import { initials } from '../utils/format';

defineProps<{
  src?: string | null;
  name: string;
  size?: string;
}>();
</script>

