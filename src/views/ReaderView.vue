<script setup lang="ts">
// 閱讀器：全螢幕看漫畫，點中間叫出工具列
import { ArrowLeftIcon, MaximizeIcon, MinimizeIcon, SlidersHorizontalIcon } from '@lucide/vue'
import { onKeyStroke, useDebounceFn, useEventListener, useFullscreen } from '@vueuse/core'
import { computed, effectScope, onBeforeUnmount, ref, shallowRef, watch, type EffectScope } from 'vue'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import PagedReader from '@/components/reader/PagedReader.vue'
import ReaderSettingsSheet from '@/components/reader/ReaderSettingsSheet.vue'
import ScrollReader from '@/components/reader/ScrollReader.vue'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { usePageUrls } from '@/composables/usePageUrls'
import { spineColor } from '@/lib/color'
import {
  getBook,
  getSeriesBooks,
  isFinished,
  saveProgress,
  saveReaderSettings,
  type Book,
  type ReaderSettings,
} from '@/storage/library'
import { useSettings } from '@/stores/settings'

const props = defineProps<{ bookId: string }>()
const router = useRouter()
const store = useSettings()

const book = shallowRef<Book | null>(null)
const seriesBooks = shallowRef<Book[]>([])
const page = ref(0)
const settings = ref<ReaderSettings>({ mode: store.settings.defaultMode, direction: store.settings.defaultDirection })
const toolbar = ref(true)
const settingsOpen = ref(false)
const reader = ref<{ next: () => void; prev: () => void }>()
let pages: ReturnType<typeof usePageUrls> | null = null
const pagesState = shallowRef<ReturnType<typeof usePageUrls> | null>(null)
// 每本書的頁面網址放在自己的 scope 裡，換書或離開時一次釋放
let pagesScope: EffectScope | null = null

const colors = computed(() => spineColor(book.value?.coverColor))
const nextBook = computed(() => {
  const list = seriesBooks.value
  const index = list.findIndex((b) => b.id === book.value?.id)
  return index >= 0 ? (list[index + 1] ?? null) : null
})

async function load(id: string) {
  const found = await getBook(id)
  if (!found) {
    toast.error('找不到這本書', { description: '可能已經被刪除了。' })
    router.replace({ name: 'library' })
    return
  }
  book.value = found
  seriesBooks.value = await getSeriesBooks(found.seriesId)
  settings.value = found.readerSettings ?? { mode: store.settings.defaultMode, direction: store.settings.defaultDirection }
  // 看完的書重新打開就從頭開始
  page.value = found.progress && !isFinished(found) ? found.progress.page : 0
  pagesScope?.stop()
  pagesScope = effectScope()
  pages = pagesScope.run(() => usePageUrls(found.id, found.pageCount))!
  pagesState.value = pages
  pages.keepAround(page.value)
  toolbar.value = true
  loadedAt = performance.now()
}
let loadedAt = 0

watch(() => props.bookId, load, { immediate: true })

// 每翻一頁就存進度（0.4 秒內連翻只存最後一次）
const persist = useDebounceFn((id: string, p: number) => saveProgress(id, p), 400)
watch(page, (p, old) => {
  pages?.keepAround(p)
  if (book.value) void persist(book.value.id, p)
  // 開始翻頁後自動收起工具列
  const fromLoad = performance.now() - loadedAt < 300
  if (old !== undefined && p !== old && !fromLoad && toolbar.value && !settingsOpen.value) toolbar.value = false
})
function flush() {
  if (book.value) void saveProgress(book.value.id, page.value)
}
useEventListener(document, 'visibilitychange', () => document.visibilityState === 'hidden' && flush())
onBeforeUnmount(() => {
  flush()
  pagesScope?.stop()
})

watch(settings, (value) => {
  // 存純物件，Vue 的 reactive 代理物件沒辦法存進 IndexedDB
  if (book.value) void saveReaderSettings(book.value.id, { mode: value.mode, direction: value.direction })
})

function onLoaded(index: number, img: HTMLImageElement) {
  pages?.setSize(index, img)
}

function onEdge(where: 'start' | 'end') {
  if (where === 'start') {
    toast('這是第一頁', { duration: 1500 })
    return
  }
  const upcoming = nextBook.value
  toast('這本看完了', {
    description: upcoming ? `下一本是「${upcoming.title}」` : '這部作品沒有下一本了。',
    action: upcoming
      ? { label: '看下一本', onClick: () => router.replace({ name: 'reader', params: { bookId: upcoming.id } }) }
      : { label: '回書架', onClick: () => router.push({ name: 'library' }) },
  })
}

// 頁碼滑桿（日漫方向時，第 1 頁在右邊）
const sliderValue = computed({
  get: () => [page.value],
  set: (value: number[]) => {
    if (value[0] !== undefined) page.value = value[0]
  },
})

// 鍵盤
function forward() {
  reader.value?.next()
}
function backward() {
  reader.value?.prev()
}
onKeyStroke(['ArrowLeft', 'ArrowRight'], (e) => {
  if (settingsOpen.value) return
  e.preventDefault()
  const leftIsNext = settings.value.mode === 'paged' && settings.value.direction === 'rtl'
  if ((e.key === 'ArrowLeft') === leftIsNext) forward()
  else backward()
})
onKeyStroke([' ', 'PageDown', 'ArrowDown'], (e) => {
  if (settingsOpen.value || settings.value.mode === 'scroll') return
  e.preventDefault()
  forward()
})
onKeyStroke(['PageUp', 'ArrowUp'], (e) => {
  if (settingsOpen.value || settings.value.mode === 'scroll') return
  e.preventDefault()
  backward()
})
onKeyStroke('Escape', () => {
  if (!settingsOpen.value) toolbar.value = !toolbar.value
})

const { isFullscreen, toggle: toggleFullscreen, isSupported: fullscreenSupported } = useFullscreen()
onKeyStroke('f', () => fullscreenSupported.value && toggleFullscreen())

function back() {
  flush()
  if (window.history.state?.back) router.back()
  else router.push({ name: 'library' })
}
</script>

<template>
  <div class="fixed inset-0 bg-page text-foreground">
    <template v-if="book && pagesState">
      <PagedReader
        v-if="settings.mode === 'paged'"
        ref="reader"
        v-model:page="page"
        :page-count="book.pageCount"
        :direction="settings.direction"
        :animate="store.animatePages"
        :urls="pagesState.urls"
        :sizes="pagesState.sizes"
        @loaded="onLoaded"
        @toggle-toolbar="toolbar = !toolbar"
        @edge="onEdge"
      />
      <ScrollReader
        v-else
        ref="reader"
        v-model:page="page"
        :page-count="book.pageCount"
        :urls="pagesState.urls"
        :sizes="pagesState.sizes"
        @loaded="onLoaded"
        @toggle-toolbar="toolbar = !toolbar"
      />

      <!-- 上方工具列：頂端那條細線是這本書的書背色 -->
      <header
        class="safe-top absolute inset-x-0 top-0 z-10 bg-background/92 backdrop-blur-sm transition-[translate,opacity] duration-300 ease-(--ease-out-expo)"
        :class="toolbar ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-full opacity-0'"
      >
        <div class="h-[3px]" :style="{ background: colors.background }" aria-hidden="true" />
        <div class="mx-auto flex h-14 max-w-6xl items-center gap-1 px-2">
          <Button variant="ghost" size="icon-lg" aria-label="回書架" @click="back"><ArrowLeftIcon class="size-5" /></Button>
          <div class="min-w-0 flex-1 px-1">
            <p class="truncate text-[15px] font-semibold">{{ book.title }}</p>
          </div>
          <Button v-if="fullscreenSupported" variant="ghost" size="icon-lg" :aria-label="isFullscreen ? '離開全螢幕' : '全螢幕'" @click="toggleFullscreen">
            <MinimizeIcon v-if="isFullscreen" class="size-5" /><MaximizeIcon v-else class="size-5" />
          </Button>
          <Button variant="ghost" size="icon-lg" aria-label="閱讀設定" @click="settingsOpen = true"><SlidersHorizontalIcon class="size-5" /></Button>
        </div>
      </header>

      <!-- 下方工具列：頁碼滑桿 -->
      <footer
        class="safe-bottom absolute inset-x-0 bottom-0 z-10 bg-background/92 backdrop-blur-sm transition-[translate,opacity] duration-300 ease-(--ease-out-expo)"
        :class="toolbar ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0'"
      >
        <div
          class="mx-auto flex h-16 max-w-3xl items-center gap-4 px-5"
          :class="settings.mode === 'paged' && settings.direction === 'rtl' ? 'flex-row-reverse' : ''"
        >
          <span class="w-10 text-center font-numeral text-xl font-[700] text-primary-ink tabular" aria-hidden="true">{{ page + 1 }}</span>
          <Slider
            v-model="sliderValue"
            :min="0"
            :max="Math.max(0, book.pageCount - 1)"
            :step="1"
            :inverted="settings.mode === 'paged' && settings.direction === 'rtl'"
            class="flex-1 py-3"
            :aria-label="`頁碼，第 ${page + 1} 頁，共 ${book.pageCount} 頁`"
          />
          <span class="w-10 text-center font-numeral text-xl font-[600] text-muted-foreground tabular" aria-hidden="true">{{ book.pageCount }}</span>
        </div>
      </footer>

      <ReaderSettingsSheet v-model:open="settingsOpen" v-model:settings="settings" />
    </template>
  </div>
</template>
