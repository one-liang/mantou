<script setup lang="ts">
import 'vue-sonner/style.css'
import { Toaster } from '@/components/ui/sonner'
import { useSettings } from '@/stores/settings'

// 啟動時套用深淺色設定
const store = useSettings()
</script>

<template>
  <RouterView />
  <Toaster position="top-center" :theme="store.isDark ? 'dark' : 'light'" />
</template>
