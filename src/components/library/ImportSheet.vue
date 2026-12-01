<script setup lang="ts">
// 匯入面板：選檔案、選資料夾（電腦）、從 Google 雲端硬碟、載入示範漫畫；看不出作品名時問要放哪部
import { ChevronLeftIcon, CloudDownloadIcon, FileArchiveIcon, FolderOpenIcon, SparklesIcon } from '@lucide/vue'
import { useMediaQuery } from '@vueuse/core'
import { computed, ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useDrive } from '@/composables/useDrive'
import { useImporter } from '@/composables/useImporter'
import DriveBrowser from './DriveBrowser.vue'
import SeriesPicker, { type SeriesOption } from './SeriesPicker.vue'

const open = defineModel<boolean>('open', { required: true })
defineProps<{ options: SeriesOption[] }>()
const { busy, progress, pending, importFiles, confirmPending, cancelPending, importDemo } = useImporter()
// 手機瀏覽器選資料夾的支援很差，只在有滑鼠的裝置顯示
const canPickFolder = useMediaQuery('(pointer: fine)')

// 面板裡的第二層：Google 雲端硬碟瀏覽器
const drive = useDrive()
const view = ref<'menu' | 'drive'>('menu')
watch(
  open,
  (isOpen) => {
    if (!isOpen) return
    // 先載入 Google 登入腳本：按「連線」時要馬上跳出視窗，不能等下載
    drive.prepare()
    view.value = drive.phase.value.kind === 'stopped' ? 'drive' : 'menu'
  },
  { immediate: true },
)
watch(drive.completed, () => (open.value = false))

const fileInput = ref<HTMLInputElement>()
const folderInput = ref<HTMLInputElement>()

async function onPicked(event: Event) {
  const input = event.target as HTMLInputElement
  const files = input.files ? [...input.files] : []
  input.value = ''
  await importFiles(files)
  if (!pending.value) open.value = false
}

// 看不出作品名的書
const seriesName = ref('')
const unknownTitles = computed(() => pending.value?.books.filter((b) => b.seriesTitle === null).map((b) => b.title) ?? [])
const unknownList = computed(() => {
  const list = unknownTitles.value
  return list.length > 4 ? `${list.slice(0, 4).join('、')} 等 ${list.length} 本` : list.join('、')
})
watch(pending, (plan) => {
  if (!plan) return
  seriesName.value = ''
  open.value = true // 拖進書庫的檔案也會走到這裡
})
watch(open, (isOpen) => {
  if (!isOpen && pending.value) cancelPending()
})
async function onConfirmSeries() {
  const title = seriesName.value.trim()
  if (!title) return
  const result = await confirmPending(title)
  // 雲端匯入中途停下來：留在面板上，顯示「繼續匯入」
  if (!result?.stopped) open.value = false
}

async function onDemo() {
  await importDemo()
  open.value = false
}
</script>

<template>
  <Sheet v-model:open="open">
    <SheetContent side="bottom" class="mx-auto max-h-[92dvh] max-w-xl rounded-t-2xl border-x px-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:bottom-6 sm:max-h-[calc(100dvh-3rem)] sm:rounded-2xl sm:border">
      <SheetHeader class="px-3">
        <div class="flex items-center gap-1">
          <Button
            v-if="view === 'drive' && !busy && !pending"
            variant="ghost"
            size="icon"
            class="-my-2 -ms-3"
            aria-label="回到匯入方式"
            @click="view = 'menu'"
          >
            <ChevronLeftIcon class="size-5" />
          </Button>
          <SheetTitle class="text-lg">{{ view === 'drive' ? '從 Google 雲端硬碟匯入' : '匯入漫畫' }}</SheetTitle>
        </div>
        <SheetDescription>漫畫只會存在這台裝置的瀏覽器裡，不會上傳到任何地方。</SheetDescription>
      </SheetHeader>

      <div v-if="busy" class="px-4 py-6" role="status" aria-live="polite">
        <p class="font-medium">匯入中…</p>
        <template v-if="progress">
          <p class="mt-1 truncate text-sm text-muted-foreground">第 {{ progress.bookIndex + 1 }} / {{ progress.bookCount }} 本：{{ progress.bookTitle }}</p>
          <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              class="h-full bg-primary-ink transition-[width] duration-300"
              :style="{ width: `${(progress.page / Math.max(1, progress.pageCount)) * 100}%` }"
            />
          </div>
          <p class="mt-1.5 text-xs text-muted-foreground tabular">{{ progress.page }} / {{ progress.pageCount }} 頁</p>
        </template>
        <p v-else class="mt-1 text-sm text-muted-foreground">正在整理檔案</p>
      </div>

      <form v-else-if="pending" class="flex min-h-0 flex-col px-3" @submit.prevent="onConfirmSeries">
        <p class="font-medium">這 {{ unknownTitles.length }} 本要放進哪部作品？</p>
        <p class="mt-1 mb-4 text-sm text-muted-foreground">從檔名看不出作品名：{{ unknownList }}</p>
        <SeriesPicker v-model="seriesName" :options="options" />
        <div class="mt-4 flex justify-end gap-2">
          <Button type="button" variant="ghost" @click="open = false">取消</Button>
          <Button type="submit" :disabled="!seriesName.trim()">匯入 {{ pending.books.length }} 本</Button>
        </div>
      </form>

      <DriveBrowser v-else-if="view === 'drive'" />

      <ul v-else class="flex flex-col">
        <li>
          <button type="button" class="flex w-full items-center gap-4 rounded-xl px-3 py-3.5 text-left hover:bg-accent" @click="fileInput?.click()">
            <span class="grid size-11 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground"><FileArchiveIcon class="size-5" /></span>
            <span>
              <span class="block font-medium">選擇檔案</span>
              <span class="block text-sm text-muted-foreground">ZIP、CBZ 可以一次選好幾個；也可以選多張圖片</span>
            </span>
          </button>
        </li>
        <li v-if="canPickFolder">
          <button type="button" class="flex w-full items-center gap-4 rounded-xl px-3 py-3.5 text-left hover:bg-accent" @click="folderInput?.click()">
            <span class="grid size-11 shrink-0 place-items-center rounded-lg bg-secondary"><FolderOpenIcon class="size-5" /></span>
            <span>
              <span class="block font-medium">選擇資料夾</span>
              <span class="block text-sm text-muted-foreground">選整部作品的資料夾，裡面每卷一個資料夾，就會一次匯入整部</span>
            </span>
          </button>
        </li>
        <li>
          <button type="button" class="flex w-full items-center gap-4 rounded-xl px-3 py-3.5 text-left hover:bg-accent" @click="view = 'drive'">
            <span class="grid size-11 shrink-0 place-items-center rounded-lg bg-secondary"><CloudDownloadIcon class="size-5" /></span>
            <span>
              <span class="block font-medium">從 Google 雲端硬碟</span>
              <span class="block text-sm text-muted-foreground">打開雲端硬碟裡的作品資料夾，整部下載到這台裝置</span>
            </span>
          </button>
        </li>
        <li>
          <button type="button" class="flex w-full items-center gap-4 rounded-xl px-3 py-3.5 text-left hover:bg-accent" @click="onDemo">
            <span class="grid size-11 shrink-0 place-items-center rounded-lg bg-secondary"><SparklesIcon class="size-5" /></span>
            <span>
              <span class="block font-medium">載入示範漫畫</span>
              <span class="block text-sm text-muted-foreground">程式畫的 6 本假漫畫，先試試翻頁手感</span>
            </span>
          </button>
        </li>
      </ul>

      <input
        ref="fileInput"
        type="file"
        class="hidden"
        multiple
        accept="image/*,.zip,.cbz,application/zip,application/x-cbz,application/vnd.comicbook+zip"
        @change="onPicked"
      />
      <input ref="folderInput" type="file" class="hidden" webkitdirectory multiple @change="onPicked" />
    </SheetContent>
  </Sheet>
</template>
