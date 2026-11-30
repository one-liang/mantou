<script setup lang="ts">
// 書庫：正在看 + 每部作品一排書背
import { PlusIcon, Settings2Icon } from '@lucide/vue'
import { useDropZone } from '@vueuse/core'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import ImportSheet from '@/components/library/ImportSheet.vue'
import NowReading from '@/components/library/NowReading.vue'
import SeriesPickerDialog from '@/components/library/SeriesPickerDialog.vue'
import ShelfRow from '@/components/library/ShelfRow.vue'
import RenameDialog from '@/components/RenameDialog.vue'
import SettingsSheet from '@/components/SettingsSheet.vue'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useImporter } from '@/composables/useImporter'
import { useShelfDrag, type ShelfDragPayload } from '@/composables/useShelfDrag'
import { useObservable } from '@/composables/useObservable'
import { filesFromDrop } from '@/lib/drop'
import { naturalCompare } from '@/lib/naming'
import {
  deleteBook,
  deleteSeries,
  moveBooks,
  observeLibrary,
  renameBook,
  renameSeries,
  type Book,
  type ShelfSeries,
} from '@/storage/library'
import { useSettings } from '@/stores/settings'

const router = useRouter()
const store = useSettings()
const library = useObservable(observeLibrary())
const { importFiles, importDemo, busy } = useImporter()

const importOpen = ref(false)
const settingsOpen = ref(false)
const activeBookId = ref<string | null>(null)

const shelves = computed(() => {
  const list = [...(library.value?.shelves ?? [])]
  if (store.settings.librarySort === 'title') return list.sort((a, b) => naturalCompare(a.series.title, b.series.title))
  return list.sort((a, b) => b.lastReadAt - a.lastReadAt || b.series.updatedAt - a.series.updatedAt)
})
const current = computed(() => library.value?.current ?? null)
const currentSeriesTitle = computed(
  () => shelves.value.find((s) => s.series.id === current.value?.seriesId)?.series.title ?? '',
)
const empty = computed(() => library.value && library.value.bookCount === 0)

function openBook(book: Book) {
  router.push({ name: 'reader', params: { bookId: book.id } })
}

function toggleSelect(bookId: string | null) {
  activeBookId.value = activeBookId.value === bookId ? null : bookId
}

// 改名 / 刪除
const renameTarget = ref<{ kind: 'book'; book: Book } | { kind: 'series'; shelf: ShelfSeries } | null>(null)
const renameOpen = ref(false)
const deleteTarget = ref<{ kind: 'book'; book: Book } | { kind: 'series'; shelf: ShelfSeries } | null>(null)
const deleteOpen = ref(false)

function askRename(target: NonNullable<typeof renameTarget.value>) {
  renameTarget.value = target
  renameOpen.value = true
}
function askDelete(target: NonNullable<typeof deleteTarget.value>) {
  deleteTarget.value = target
  deleteOpen.value = true
}
async function doRename(value: string) {
  const t = renameTarget.value
  if (t?.kind === 'book') await renameBook(t.book.id, value)
  if (t?.kind === 'series' && (await renameSeries(t.shelf.series.id, value)) === 'merged') {
    toast.success(`已和「${value}」合併成同一部`)
  }
}

// 移到其他作品 / 併入其他作品
const moveTarget = ref<{ kind: 'book'; book: Book } | { kind: 'series'; shelf: ShelfSeries } | null>(null)
const moveOpen = ref(false)
function askMove(target: NonNullable<typeof moveTarget.value>) {
  moveTarget.value = target
  moveOpen.value = true
}
const seriesOptions = computed(() =>
  [...shelves.value]
    .sort((a, b) => naturalCompare(a.series.title, b.series.title))
    .map((s) => ({ id: s.series.id, title: s.series.title, count: s.books.length })),
)
const moveCopy = computed(() => {
  const t = moveTarget.value
  const sourceId = t?.kind === 'book' ? t.book.seriesId : t?.shelf.series.id
  const options = seriesOptions.value.filter((o) => o.id !== sourceId)
  if (t?.kind === 'series') {
    return {
      title: `把「${t.shelf.series.title}」併入哪部作品？`,
      description: `這 ${t.shelf.books.length} 本會搬過去，閱讀進度不變。也可以按住作品名，直接拖到別排。`,
      options,
      allowNew: false,
      confirmLabel: '合併',
    }
  }
  return {
    title: `把「${t?.book.title ?? ''}」移到哪部作品？`,
    description: '閱讀進度不變。也可以按住書背，直接拖到別排。',
    options,
    allowNew: true,
    confirmLabel: '移過去',
  }
})
async function doMove(seriesTitle: string) {
  const t = moveTarget.value
  if (t?.kind === 'book') {
    await moveBooks([t.book.id], seriesTitle)
    toast.success(`已移到「${seriesTitle}」`)
  }
  if (t?.kind === 'series') {
    await moveBooks(t.shelf.books.map((b) => b.id), seriesTitle)
    toast.success(`已併入「${seriesTitle}」`)
  }
}
async function doDelete() {
  const t = deleteTarget.value
  if (t?.kind === 'book') {
    if (activeBookId.value === t.book.id) activeBookId.value = null
    await deleteBook(t.book.id)
  }
  if (t?.kind === 'series') await deleteSeries(t.shelf.series.id)
}
const deleteCopy = computed(() => {
  const t = deleteTarget.value
  if (t?.kind === 'series') {
    return { title: `刪除「${t.shelf.series.title}」整部作品？`, description: `這 ${t.shelf.books.length} 本會從這台裝置刪除，閱讀進度也會一起消失，無法復原。` }
  }
  if (t?.kind === 'book') return { title: `刪除「${t.book.title}」？`, description: '這本會從這台裝置刪除，閱讀進度也會一起消失，無法復原。' }
  return { title: '', description: '' }
})

// 書背或作品名拖到別排放開：移過去／整部合併，toast 可以復原
useShelfDrag({ onDrop: (payload, targetId) => void dropOnShelf(payload, targetId) })
async function dropOnShelf(payload: ShelfDragPayload, targetId: string) {
  const target = shelves.value.find((s) => s.series.id === targetId)
  const source = shelves.value.find((s) => s.series.id === payload.seriesId)
  if (!target || !source) return
  const ids = payload.kind === 'book' ? [payload.bookId] : source.books.map((b) => b.id)
  const from = source.series.title
  const to = target.series.title
  await moveBooks(ids, to)
  toast.success(payload.kind === 'book' ? `已把「${payload.label}」移到「${to}」` : `已把「${from}」併入「${to}」`, {
    duration: 6000,
    action: { label: '復原', onClick: () => void moveBooks(ids, from) },
  })
}

// 電腦上可以直接把檔案或好幾個資料夾一起拖進來
const dropZone = ref<HTMLElement>()
const { isOverDropZone } = useDropZone(dropZone, {
  onDrop: (_files, event) => {
    void filesFromDrop(event.dataTransfer).then(importFiles)
  },
})
</script>

<template>
  <div ref="dropZone" class="min-h-dvh pb-16">
    <header class="safe-top sticky top-0 z-20 bg-background/95 backdrop-blur-sm">
      <div class="mx-auto flex h-16 max-w-6xl items-center gap-2 px-3 sm:px-6">
        <h1 class="flex items-baseline gap-2 px-2">
          <span class="font-numeral text-[26px] leading-none font-[780] tracking-[0.01em]">Mantou</span>
          <span class="text-sm font-medium text-muted-foreground">饅頭</span>
        </h1>
        <Button class="ms-auto" :disabled="busy" @click="importOpen = true"><PlusIcon />匯入</Button>
        <Button variant="ghost" size="icon" aria-label="設定" @click="settingsOpen = true"><Settings2Icon /></Button>
      </div>
    </header>

    <main class="mx-auto max-w-6xl">
      <!-- 載入中：什麼都不畫，避免閃一下空書架 -->
      <template v-if="library">
        <!-- 空書架 -->
        <section v-if="empty" class="flex flex-col items-start px-5 pt-10 sm:px-8 sm:pt-16">
          <div class="relative h-[176px] w-full max-w-md" aria-hidden="true">
            <span class="absolute bottom-4 left-6 h-[150px] w-[34px] rounded-[3px] border border-dashed border-shelf-edge" />
            <span class="absolute bottom-4 left-[66px] h-[132px] w-[30px] rounded-[3px] border border-dashed border-shelf-edge" />
            <span class="absolute bottom-4 left-[102px] h-[160px] w-[38px] rounded-[3px] border border-dashed border-shelf-edge" />
            <span class="absolute bottom-[160px] left-[115px] h-6 w-[7px] rounded-t-[2px] bg-primary" />
            <span class="absolute inset-x-0 bottom-2.5 h-1.5 bg-shelf" />
            <span class="absolute inset-x-0 bottom-0 h-2.5 bg-shelf-edge" />
          </div>
          <h2 class="mt-8 text-2xl font-bold">書架還是空的</h2>
          <p class="mt-2 max-w-md text-muted-foreground">
            把手上的漫畫檔匯入進來：ZIP、CBZ，或一整個資料夾的圖片都可以。檔案只存在這台裝置裡。
          </p>
          <div class="mt-6 flex flex-wrap gap-3">
            <Button size="lg" @click="importOpen = true"><PlusIcon />匯入漫畫</Button>
            <Button size="lg" variant="secondary" :disabled="busy" @click="importDemo">先用示範漫畫試試</Button>
          </div>
        </section>

        <template v-else>
          <NowReading v-if="current" class="pt-6 sm:pt-10" :book="current" :series-title="currentSeriesTitle" @open="openBook(current)" />

          <div class="mt-10 flex items-center gap-3 px-5 sm:mt-14 sm:px-8">
            <h2 class="text-sm font-medium text-muted-foreground">書架</h2>
            <ToggleGroup v-model="store.settings.librarySort" type="single" size="sm" class="ms-auto" aria-label="排序">
              <ToggleGroupItem value="recent" class="h-11 px-3.5">最近看的</ToggleGroupItem>
              <ToggleGroupItem value="title" class="h-11 px-3.5">名稱</ToggleGroupItem>
            </ToggleGroup>
          </div>

          <div class="mt-4 grid gap-9 lg:grid-cols-2 lg:gap-x-0 lg:gap-y-12">
            <ShelfRow
              v-for="shelf in shelves"
              :key="shelf.series.id"
              :shelf="shelf"
              :active-book-id="activeBookId"
              @select="toggleSelect"
              @open="openBook"
              :can-merge="shelves.length > 1"
              @rename-book="(book) => askRename({ kind: 'book', book })"
              @move-book="(book) => askMove({ kind: 'book', book })"
              @delete-book="(book) => askDelete({ kind: 'book', book })"
              @rename-series="(s) => askRename({ kind: 'series', shelf: s })"
              @merge-series="(s) => askMove({ kind: 'series', shelf: s })"
              @delete-series="(s) => askDelete({ kind: 'series', shelf: s })"
            />
          </div>
        </template>
      </template>
    </main>

    <div
      v-if="isOverDropZone"
      class="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-primary-ink bg-background/85"
    >
      <p class="text-lg font-medium">放開就匯入</p>
    </div>

    <ImportSheet v-model:open="importOpen" :options="seriesOptions" />
    <SeriesPickerDialog
      v-model:open="moveOpen"
      :title="moveCopy.title"
      :description="moveCopy.description"
      :options="moveCopy.options"
      :allow-new="moveCopy.allowNew"
      :confirm-label="moveCopy.confirmLabel"
      @pick="doMove"
    />
    <SettingsSheet v-model:open="settingsOpen" />
    <RenameDialog
      v-model:open="renameOpen"
      :title="renameTarget?.kind === 'series' ? '改作品名' : '改書名'"
      :value="renameTarget?.kind === 'series' ? renameTarget.shelf.series.title : renameTarget?.kind === 'book' ? renameTarget.book.title : ''"
      @save="doRename"
    />
    <ConfirmDialog
      v-model:open="deleteOpen"
      :title="deleteCopy.title"
      :description="deleteCopy.description"
      confirm-label="刪除"
      @confirm="doDelete"
    />
  </div>
</template>
