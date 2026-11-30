<script setup lang="ts">
// 一部作品 = 書架上的一排書背
import { CombineIcon, EllipsisIcon, FolderInputIcon, PencilIcon, PlayIcon, Trash2Icon } from '@lucide/vue'
import { computed, nextTick, ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { isFinished, pagesLeft, type Book, type ShelfSeries } from '@/storage/library'
import BookSpine from './BookSpine.vue'

const props = defineProps<{ shelf: ShelfSeries; activeBookId: string | null; canMerge: boolean }>()
const emit = defineEmits<{
  select: [bookId: string | null]
  open: [book: Book]
  renameBook: [book: Book]
  moveBook: [book: Book]
  deleteBook: [book: Book]
  renameSeries: [shelf: ShelfSeries]
  mergeSeries: [shelf: ShelfSeries]
  deleteSeries: [shelf: ShelfSeries]
}>()

const track = ref<HTMLElement>()
const activeBook = computed(() => props.shelf.books.find((b) => b.id === props.activeBookId) ?? null)

function status(book: Book): string {
  if (!book.progress) return `未讀・共 ${book.pageCount} 頁`
  if (isFinished(book)) return `讀完・共 ${book.pageCount} 頁`
  return `還有 ${pagesLeft(book)} 頁・共 ${book.pageCount} 頁`
}

function actionLabel(book: Book): string {
  if (!book.progress) return '開始看'
  return isFinished(book) ? '從頭再看' : '繼續看'
}

// 抽出的書背捲進畫面裡
watch(activeBook, async (book) => {
  if (!book) return
  await nextTick()
  const el = track.value?.querySelector<HTMLElement>(`[data-book="${book.id}"]`)
  setTimeout(() => el?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' }), 260)
})
</script>

<template>
  <section class="group/shelf min-w-0" :aria-label="shelf.series.title">
    <header class="flex items-center gap-3 px-5 sm:px-8">
      <h3 class="min-w-0 truncate text-[17px] font-semibold tracking-wide">{{ shelf.series.title }}</h3>
      <span class="shrink-0 text-sm text-muted-foreground tabular">{{ shelf.books.length }} 本</span>
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button variant="ghost" size="icon" class="ms-auto text-muted-foreground" :aria-label="`${shelf.series.title} 的更多動作`">
            <EllipsisIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem @select="emit('renameSeries', shelf)"><PencilIcon />改作品名</DropdownMenuItem>
          <DropdownMenuItem v-if="canMerge" @select="emit('mergeSeries', shelf)"><CombineIcon />併入其他作品</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" @select="emit('deleteSeries', shelf)"><Trash2Icon />刪除整部作品</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>

    <!-- 書背 + 層板 -->
    <div class="relative mt-1">
      <div
        ref="track"
        class="scrollbar-none flex items-end overflow-x-auto px-5 pt-7 pb-0 sm:px-8"
        role="list"
      >
        <div v-for="(book, index) in shelf.books" :key="book.id" role="listitem" :data-book="book.id">
          <BookSpine
            :book="book"
            :series-title="shelf.series.title"
            :index="index"
            :active="book.id === activeBookId"
            @select="emit('select', book.id)"
            @open="emit('open', book)"
          />
        </div>
        <span class="w-5 shrink-0 sm:w-8" aria-hidden="true" />
      </div>
      <!-- 層板：上面一條板面，前面一條板緣 -->
      <div class="h-1.5 bg-shelf" aria-hidden="true" />
      <div class="h-2.5 bg-shelf-edge" aria-hidden="true" />
    </div>

    <!-- 抽出那本的資訊 -->
    <div
      v-if="activeBook"
      class="mx-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border py-3 sm:mx-8"
    >
      <div class="min-w-0 flex-1">
        <p class="truncate font-medium">{{ activeBook.title }}</p>
        <p class="text-sm text-muted-foreground tabular">{{ status(activeBook) }}</p>
      </div>
      <Button variant="secondary" @click="emit('open', activeBook)">
        <PlayIcon />{{ actionLabel(activeBook) }}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button variant="ghost" size="icon" :aria-label="`${activeBook.title} 的更多動作`"><EllipsisIcon /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem @select="emit('renameBook', activeBook)"><PencilIcon />改書名</DropdownMenuItem>
          <DropdownMenuItem @select="emit('moveBook', activeBook)"><FolderInputIcon />移到其他作品</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" @select="emit('deleteBook', activeBook)"><Trash2Icon />刪除這本</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </section>
</template>
