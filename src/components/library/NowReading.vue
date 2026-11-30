<script setup lang="ts">
// 「正在看」：被抽出半本的那一本，書背連著封面
import { BookOpenIcon } from '@lucide/vue'
import { computed } from 'vue'
import { Button } from '@/components/ui/button'
import { useObjectUrl } from '@/composables/useObjectUrl'
import { spineColor } from '@/lib/color'
import { volumeNumber } from '@/lib/naming'
import { pagesLeft, type Book } from '@/storage/library'

const props = defineProps<{ book: Book; seriesTitle: string }>()
const emit = defineEmits<{ open: [] }>()

const coverUrl = useObjectUrl(() => props.book.cover)
const colors = computed(() => spineColor(props.book.coverColor))
const numeral = computed(() => volumeNumber(props.book.title))
const left = computed(() => pagesLeft(props.book))
const page = computed(() => (props.book.progress?.page ?? 0) + 1)
</script>

<template>
  <section class="px-5 sm:px-8" aria-label="正在看">
    <div class="grid grid-cols-[minmax(0,42%)_1fr] items-end gap-5 sm:grid-cols-[220px_1fr] sm:gap-8">
      <!-- 書：左邊一條書背，右邊封面，整本微微往上抽出；栞跟書架上一樣從書背頂端露出 -->
      <div class="relative -translate-y-2 transition-[translate] duration-500 ease-(--ease-out-expo) hover:-translate-y-3 motion-reduce:transition-none">
        <button
          type="button"
          class="flex aspect-[2/3] w-full overflow-hidden rounded-[4px] shadow-[0_18px_40px_-18px_rgb(0_0_0/0.7)]"
          :aria-label="`繼續看 ${book.title}`"
          @click="emit('open')"
        >
          <span
            class="flex w-[14%] shrink-0 flex-col items-center justify-end pb-2"
            :style="{ background: colors.background, color: colors.foreground }"
          >
            <span v-if="numeral" class="font-numeral text-xl leading-none font-[750]">{{ numeral }}</span>
          </span>
          <img v-if="coverUrl" :src="coverUrl" alt="" class="min-w-0 flex-1 object-cover" draggable="false" />
        </button>
        <span
          class="pointer-events-none absolute -top-3 left-[calc(7%-3.5px)] h-5 w-[7px] rounded-t-[2px] bg-primary ring-2 ring-background"
          aria-hidden="true"
        />
      </div>

      <div class="min-w-0 pb-2">
        <h2 id="now-reading-title" class="line-clamp-2 text-xl leading-snug font-bold sm:text-2xl">{{ seriesTitle }}</h2>
        <p class="mt-0.5 truncate text-muted-foreground">{{ book.title }}</p>
        <p class="mt-4 flex items-baseline gap-1.5">
          <span class="text-sm text-muted-foreground">還有</span>
          <span class="font-numeral text-[44px] leading-none font-[750] text-foreground">{{ left }}</span>
          <span class="text-sm text-muted-foreground">頁</span>
        </p>
        <p class="mt-1 text-xs text-muted-foreground tabular">看到第 {{ page }} 頁，共 {{ book.pageCount }} 頁</p>
        <Button size="lg" class="mt-4 w-full sm:w-auto" @click="emit('open')">
          <BookOpenIcon />繼續看
        </Button>
      </div>
    </div>
  </section>
</template>
