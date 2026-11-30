<script setup lang="ts">
// 直向捲動（條漫）：所有頁上下接在一起，只載入看得到的附近幾頁
import { useEventListener } from '@vueuse/core'
import { nextTick, onMounted, ref, watch } from 'vue'
import type { PageSize } from '@/composables/usePageUrls'

const props = defineProps<{
  pageCount: number
  urls: Map<number, string>
  sizes: Map<number, PageSize>
}>()
const page = defineModel<number>('page', { required: true })
const emit = defineEmits<{ toggleToolbar: []; loaded: [index: number, img: HTMLImageElement] }>()

const scroller = ref<HTMLElement>()
const items = ref<HTMLElement[]>([])
let ignoreScrollUntil = 0
let lastReported = page.value

function ratio(index: number) {
  const size = props.sizes.get(index)
  return size ? `${size.width} / ${size.height}` : '2 / 3'
}

function scrollToPage(index: number, smooth = false) {
  const el = items.value[index]
  if (!el || !scroller.value) return
  ignoreScrollUntil = performance.now() + (smooth ? 600 : 120)
  scroller.value.scrollTo({ top: el.offsetTop, behavior: smooth ? 'smooth' : 'instant' })
}

/** 找出畫面 35% 高度那條線上的是第幾頁 */
function currentFromScroll() {
  const el = scroller.value
  if (!el || performance.now() < ignoreScrollUntil) return
  const line = el.scrollTop + el.clientHeight * 0.35
  let lo = 0
  let hi = items.value.length - 1
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if (items.value[mid]!.offsetTop <= line) lo = mid
    else hi = mid - 1
  }
  if (lo !== page.value) {
    lastReported = lo
    page.value = lo
  }
}

let frame = 0
useEventListener(scroller, 'scroll', () => {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(currentFromScroll)
}, { passive: true })

// 從工具列跳頁時捲過去
watch(page, (index) => {
  if (index !== lastReported) scrollToPage(index)
  lastReported = index
})

onMounted(async () => {
  await nextTick()
  scrollToPage(page.value)
})

// 點一下（沒有拖動）切換工具列
let down = { x: 0, y: 0, t: 0 }
function onPointerDown(e: PointerEvent) {
  down = { x: e.clientX, y: e.clientY, t: performance.now() }
}
function onPointerUp(e: PointerEvent) {
  if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8 && performance.now() - down.t < 400) emit('toggleToolbar')
}

defineExpose({
  next: () => scroller.value?.scrollBy({ top: scroller.value.clientHeight * 0.85, behavior: 'smooth' }),
  prev: () => scroller.value?.scrollBy({ top: -scroller.value.clientHeight * 0.85, behavior: 'smooth' }),
})
</script>

<template>
  <div
    ref="scroller"
    class="size-full overflow-y-auto overscroll-contain [overflow-anchor:auto]"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
  >
    <div class="mx-auto max-w-[900px]">
      <div
        v-for="index in pageCount"
        :key="index"
        ref="items"
        class="relative w-full"
        :style="{ aspectRatio: ratio(index - 1) }"
      >
        <img
          v-if="urls.get(index - 1)"
          :src="urls.get(index - 1)"
          :alt="`第 ${index} 頁`"
          class="block size-full object-contain"
          draggable="false"
          @load="emit('loaded', index - 1, $event.target as HTMLImageElement)"
        />
      </div>
    </div>
  </div>
</template>
