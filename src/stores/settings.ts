// 全域偏好設定，存在 localStorage
import { useMediaQuery, useStorage } from '@vueuse/core'
import { defineStore } from 'pinia'
import { computed, watchEffect } from 'vue'
import type { ReadingDirection, ReadingMode } from '@/storage/library'

export type Theme = 'dark' | 'light' | 'system'
export type LibrarySort = 'recent' | 'title'

interface Settings {
  theme: Theme
  /** 翻頁動畫 */
  pageAnimation: boolean
  defaultMode: ReadingMode
  defaultDirection: ReadingDirection
  librarySort: LibrarySort
}

const DEFAULTS: Settings = {
  theme: 'dark',
  pageAnimation: true,
  defaultMode: 'paged',
  defaultDirection: 'rtl',
  librarySort: 'recent',
}

export const useSettings = defineStore('settings', () => {
  const settings = useStorage<Settings>('mantou:settings', DEFAULTS, localStorage, { mergeDefaults: true })
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')

  const isDark = computed(() => settings.value.theme === 'dark' || (settings.value.theme === 'system' && prefersDark.value))
  /** 系統要求減少動態時，一律不播翻頁動畫 */
  const animatePages = computed(() => settings.value.pageAnimation && !prefersReducedMotion.value)

  watchEffect(() => {
    document.documentElement.classList.toggle('dark', isDark.value)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark.value ? '#100e0c' : '#f5f3ef')
  })

  return { settings, isDark, animatePages, prefersReducedMotion }
})
