<script setup lang="ts">
// 匯入面板：選檔案、選資料夾（電腦）、載入示範漫畫；看不出作品名時問要放哪部
import { FileArchiveIcon, FolderOpenIcon, SparklesIcon } from '@lucide/vue'
import { useMediaQuery } from '@vueuse/core'
import { computed, ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useImporter } from '@/composables/useImporter'
import SeriesPicker, { type SeriesOption } from './SeriesPicker.vue'

const open = defineModel<boolean>('open', { required: true })
defineProps<{ options: SeriesOption[] }>()
const { busy, progress, pending, importFiles, confirmPending, cancelPending, importDemo } = useImporter()
// 手機瀏覽器選資料夾的支援很差，只在有滑鼠的裝置顯示
const canPickFolder = useMediaQuery('(pointer: fine)')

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
  await confirmPending(title)
  open.value = false
}

async function onDemo() {
  await importDemo()
  open.value = false
}
</script>

<template>
  <Sheet v-model:open="open">
    <SheetContent side="bottom" class="mx-auto max-w-xl rounded-t-2xl border-x px-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:bottom-6 sm:rounded-2xl sm:border">
      <SheetHeader class="px-3">
        <SheetTitle class="text-lg">匯入漫畫</SheetTitle>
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
