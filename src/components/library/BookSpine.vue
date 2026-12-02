<script setup lang="ts">
// 一本書的書背。被選中時「抽出」：書背沿書架展開成封面（GSAP）
import gsap from 'gsap'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useObjectUrl } from '@/composables/useObjectUrl'
import { useShelfDrag } from '@/composables/useShelfDrag'
import { spineColor } from '@/lib/color'
import { volumeNumber } from '@/lib/naming'
import { isFinished, type Book } from '@/storage/library'
import { useSettings } from '@/stores/settings'

const props = defineProps<{
  book: Book
  seriesTitle: string
  index: number
  active: boolean
}>()
const emit = defineEmits<{ select: []; open: [] }>()

const store = useSettings()
const root = ref<HTMLElement>()
const coverUrl = useObjectUrl(() => props.book.cover)
const colors = computed(() => spineColor(props.book.coverColor))
const numeral = computed(() => volumeNumber(props.book.title) ?? String(props.index + 1))
const reading = computed(() => !!props.book.progress && !isFinished(props.book))
const finished = computed(() => isFinished(props.book))
/** 栞露出的高度：讀越多露出越多（最多多 6px） */
const bookmarkOffset = computed(() => {
  if (!props.book.progress) return 0
  return Math.round((props.book.progress.page / Math.max(1, props.book.pageCount - 1)) * 100)
})

const SPINE = 46
const COVER = 144

let tween: gsap.core.Tween | null = null
watch(
  () => props.active,
  (active) => {
    if (!root.value) return
    tween?.kill()
    const width = active ? SPINE + COVER : SPINE
    if (store.prefersReducedMotion) {
      gsap.set(root.value, { width })
      return
    }
    tween = gsap.to(root.value, {
      width,
      duration: active ? 0.55 : 0.35,
      ease: active ? 'expo.out' : 'power3.out',
    })
  },
)
onBeforeUnmount(() => tween?.kill())

function onClick() {
  if (props.active) emit('open')
  else emit('select')
}

// 按住書背拖到別排：這本移過去
const spine = ref<HTMLElement>()
const { drag, press } = useShelfDrag()
const lifted = computed(() => drag.lifted?.kind === 'book' && drag.lifted.bookId === props.book.id)
function onPress(event: PointerEvent) {
  if (!spine.value) return
  press(event, { kind: 'book', bookId: props.book.id, seriesId: props.book.seriesId, label: props.book.title }, { clone: spine.value })
}
</script>

<template>
  <button
    ref="root"
    type="button"
    class="group relative me-[3px] flex h-[216px] shrink-0 items-stretch rounded-[3px] text-left transition-[translate,opacity] duration-500 ease-(--ease-out-expo) select-none [-webkit-touch-callout:none] focus-visible:outline-offset-4 motion-reduce:transition-none"
    :class="[active ? '-translate-y-2 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.7)]' : '', lifted ? 'opacity-20' : '']"
    :style="{ width: `${active ? SPINE + COVER : SPINE}px` }"
    :aria-pressed="active"
    :aria-label="`${book.title}，${active ? '再點一下開始看' : '點一下抽出'}`"
    @click="onClick"
    @pointerdown="onPress"
  >
    <!-- 書背 -->
    <span
      ref="spine"
      class="relative z-10 flex h-full shrink-0 flex-col items-center justify-between rounded-[3px] pt-3 pb-2 transition-[translate] duration-300 ease-(--ease-out-expo)"
      :class="active ? '' : 'group-hover:-translate-y-1.5'"
      :style="{ width: `${SPINE}px`, background: colors.background, color: colors.foreground }"
    >
      <!-- 直排時行高就是欄寬：粗體中文字比 1em 寬（Android 的 Noto 約 1.45em），行高太小左右會被 overflow 切掉。
           font-spine 讓中文字左右置中（原因見 style.css 的 Spine Strut） -->
      <span class="writing-vertical max-h-[132px] overflow-hidden font-spine text-[15px] leading-[1.6] font-bold tracking-[0.06em] text-ellipsis whitespace-nowrap">
        {{ seriesTitle }}
      </span>
      <span class="font-numeral text-[30px] leading-[0.85] font-[750]">{{ numeral }}</span>
      <!-- 讀完：底部蓋「完」印 -->
      <span
        v-if="finished"
        class="absolute bottom-[54px] left-1/2 grid size-6 -translate-x-1/2 place-items-center rounded-full border-[1.5px] text-[11px] leading-none font-bold"
        :style="{ borderColor: colors.foreground, color: colors.foreground }"
        aria-label="讀完"
      >完</span>
      <!-- 閱讀中：頂端露出一張栞 -->
      <span
        v-if="reading"
        class="absolute -top-3 left-[9px] h-5 w-[7px] rounded-t-[2px] bg-primary ring-2 ring-background"
        :style="{ transform: `translateY(${-Math.min(6, bookmarkOffset / 20)}px)` }"
        aria-label="閱讀中"
      />
    </span>

    <!-- 抽出後露出的封面：外層跟著按鈕變寬，把封面一點點露出來 -->
    <span class="relative h-full min-w-0 flex-1 overflow-hidden rounded-r-[3px]" :aria-hidden="!active">
      <span class="absolute inset-y-0 left-0 bg-muted" :style="{ width: `${COVER}px` }">
        <img v-if="coverUrl" :src="coverUrl" alt="" class="size-full object-cover" draggable="false" />
        <span class="absolute inset-y-0 left-0 w-px bg-black/40" />
      </span>
    </span>
  </button>
</template>

