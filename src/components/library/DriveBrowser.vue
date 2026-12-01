<script setup lang="ts">
// 匯入面板裡的 Google 雲端硬碟瀏覽器：連線 → 一層層打開資料夾 → 匯入目前這個資料夾
import { CheckIcon, ChevronRightIcon, FolderIcon, ImageIcon } from '@lucide/vue'
import { computed } from 'vue'
import { Button } from '@/components/ui/button'
import { DRIVE_ROOT, hasRoomFor, isFolder, useDrive } from '@/composables/useDrive'
import { formatBytes } from '@/lib/format'
import { isImageName } from '@/lib/naming'

const drive = useDrive()
const { ready, connected, connecting, error, trail, entries, loading, phase, importedIds } = drive

const current = computed(() => trail.value[trail.value.length - 1]!)
const atRoot = computed(() => current.value.id === DRIVE_ROOT.id)
const folders = computed(() => entries.value?.filter(isFolder) ?? [])
const images = computed(() => entries.value?.filter((e) => !isFolder(e) && isImageName(e.name)) ?? [])
const imageBytes = computed(() => images.value.reduce((sum, e) => sum + (e.size ?? 0), 0))

const review = computed(() => (phase.value.kind === 'review' ? phase.value.review : null))
const roomOk = computed(() => !review.value || hasRoomFor(review.value))
/** 依作品分組，讓使用者匯入前看一眼分得對不對 */
const reviewGroups = computed(() => {
  const groups = new Map<string, number>()
  for (const book of review.value?.books ?? []) {
    const key = book.seriesTitle ?? ''
    groups.set(key, (groups.get(key) ?? 0) + 1)
  }
  return [...groups].map(([title, count]) => ({ title, count }))
})
const BIG_DOWNLOAD = 50 * 1024 * 1024
</script>

<template>
  <div class="flex min-h-0 flex-col">
    <!-- 匯入到一半連線過期 -->
    <div v-if="phase.kind === 'stopped'" class="px-3 py-2" role="status">
      <p class="font-medium">Google 連線過期了，匯入先停在這裡</p>
      <p class="mt-1 text-sm text-muted-foreground">
        「{{ phase.folder.name }}」已經匯入 {{ phase.importedCount }} 本。按「繼續匯入」重新連線，已經匯入的卷會跳過，不會重抓。
      </p>
      <p v-if="error && !error.startsWith('Google 連線過期')" class="mt-3 text-sm text-destructive" role="alert">{{ error }}</p>
      <div class="mt-4 flex justify-end gap-2">
        <Button variant="ghost" @click="drive.backToBrowse()">先不要</Button>
        <Button :disabled="!ready || connecting" @click="drive.resume()">{{ connecting ? '等待 Google 授權…' : '繼續匯入' }}</Button>
      </div>
    </div>

    <!-- 還沒連線 -->
    <div v-else-if="!connected" class="px-3 py-2">
      <p class="text-sm text-muted-foreground">
        連上你的 Google 雲端硬碟，打開放漫畫的資料夾，就能整部匯入。Mantou 只會讀取，不會修改或刪除任何檔案；連線只在這次使用期間有效，大約一小時後自動失效。
      </p>
      <p v-if="error" class="mt-3 text-sm text-destructive" role="alert">{{ error }}</p>
      <p v-if="!drive.configured" class="mt-3 text-sm text-destructive" role="alert">還沒設定 Google Client ID（src/lib/drive/config.ts）。</p>
      <Button class="mt-4 w-full sm:w-auto" size="lg" :disabled="!drive.configured || !ready || connecting" @click="drive.connect()">
        {{ connecting ? '等待 Google 授權…' : ready || !drive.configured ? '連線 Google 雲端硬碟' : '正在準備 Google 登入…' }}
      </Button>
    </div>

    <!-- 讀整棵資料夾樹，算要下載多少 -->
    <div v-else-if="phase.kind === 'planning'" class="px-3 py-6" role="status" aria-live="polite">
      <p class="font-medium">正在讀取「{{ phase.folder.name }}」</p>
      <p class="mt-1 text-sm text-muted-foreground tabular">已經打開 {{ phase.scanned }} 個資料夾，資料夾多的話要等一下</p>
    </div>

    <!-- 匯入前確認 -->
    <div v-else-if="review" class="flex min-h-0 flex-col px-3">
      <p class="font-medium">匯入「{{ review.folder.name }}」</p>
      <dl v-if="review.books.length" class="mt-4 grid grid-cols-4 gap-2">
        <div>
          <dt class="sr-only">作品</dt>
          <dd><span class="font-numeral text-[28px] leading-none font-[750]">{{ review.seriesCount }}</span> <span class="text-sm text-muted-foreground">部</span></dd>
        </div>
        <div>
          <dt class="sr-only">卷</dt>
          <dd><span class="font-numeral text-[28px] leading-none font-[750]">{{ review.books.length }}</span> <span class="text-sm text-muted-foreground">卷</span></dd>
        </div>
        <div>
          <dt class="sr-only">頁</dt>
          <dd><span class="font-numeral text-[28px] leading-none font-[750]">{{ review.pageCount }}</span> <span class="text-sm text-muted-foreground">頁</span></dd>
        </div>
        <div>
          <dt class="sr-only">大小</dt>
          <dd><span class="text-sm text-muted-foreground">約</span> <span class="font-numeral text-[28px] leading-none font-[750]">{{ formatBytes(review.bytes) }}</span></dd>
        </div>
      </dl>

      <ul v-if="review.books.length" class="-mx-1 mt-4 max-h-40 overflow-y-auto text-sm" aria-label="會匯入的作品">
        <li v-for="group in reviewGroups" :key="group.title" class="flex min-h-9 items-center gap-3 rounded-lg px-1">
          <span class="min-w-0 flex-1 truncate" :class="group.title ? '' : 'text-muted-foreground'">{{ group.title || '看不出作品名（匯入前會問你）' }}</span>
          <span class="shrink-0 text-muted-foreground tabular">{{ group.count }} 卷</span>
        </li>
      </ul>

      <div class="mt-3 flex flex-col gap-1.5 text-sm text-muted-foreground">
        <p v-if="!review.books.length && review.alreadyCount">這裡的 {{ review.alreadyCount }} 卷都已經在書架上了。</p>
        <p v-else-if="!review.books.length">這個資料夾裡沒有圖片。散圖要放在「作品／卷」的資料夾裡。</p>
        <p v-else-if="review.alreadyCount">另外有 {{ review.alreadyCount }} 卷已經在書架上，這次跳過。</p>
        <p v-if="review.plan.skipped.length" class="truncate">會略過 {{ review.plan.skipped.length }} 個不是圖片的項目：{{ review.plan.skipped.slice(0, 2).join('、') }}</p>
        <p v-if="review.books.length && review.bytes > BIG_DOWNLOAD">檔案不小，建議連上 Wi-Fi 再匯入；匯入時讓畫面保持開著，不要切到別的 App。</p>
        <p v-if="!roomOk" class="text-destructive" role="alert">
          空間不夠：這次大約需要 {{ formatBytes(review.bytes) }}，這台裝置只剩約 {{ formatBytes(review.freeBytes ?? 0) }}。先刪掉幾本看完的書，或打開作品資料夾只匯入其中幾卷。
        </p>
      </div>
      <p v-if="error" class="mt-3 text-sm text-destructive" role="alert">{{ error }}</p>

      <div class="mt-5 flex justify-end gap-2">
        <Button variant="ghost" @click="drive.backToBrowse()">返回</Button>
        <Button :disabled="!review.books.length || !roomOk || connecting" @click="drive.startImport(review)">開始匯入</Button>
      </div>
    </div>

    <!-- 瀏覽資料夾 -->
    <template v-else>
      <nav aria-label="資料夾路徑" class="-mt-1 overflow-x-auto px-1 [scrollbar-width:none]">
        <ol class="flex w-max items-center text-sm">
          <li v-for="(crumb, index) in trail" :key="crumb.id + index" class="flex items-center">
            <ChevronRightIcon v-if="index > 0" class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <button
              type="button"
              class="max-w-[12rem] min-h-11 truncate rounded-lg px-2 hover:bg-accent"
              :class="index === trail.length - 1 ? 'font-medium' : 'text-muted-foreground'"
              :aria-current="index === trail.length - 1 ? 'location' : undefined"
              @click="drive.goTo(index)"
            >
              {{ crumb.name }}
            </button>
          </li>
        </ol>
      </nav>

      <div class="min-h-32 overflow-y-auto overscroll-contain border-y border-border">
        <p v-if="loading && !entries" class="px-3 py-6 text-sm text-muted-foreground" role="status">讀取中…</p>
        <div v-else-if="error" class="px-3 py-6">
          <p class="text-sm text-destructive" role="alert">{{ error }}</p>
          <Button variant="secondary" class="mt-3" @click="drive.load()">再試一次</Button>
        </div>
        <ul v-else-if="entries" class="py-1">
          <li v-for="entry in folders" :key="entry.id">
            <button type="button" class="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left hover:bg-accent" @click="drive.openFolder(entry)">
              <FolderIcon class="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span class="min-w-0 flex-1 truncate">{{ entry.name }}</span>
              <span v-if="importedIds.has(entry.id)" class="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                <CheckIcon class="size-3.5" aria-hidden="true" />已在書架
              </span>
              <ChevronRightIcon class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </button>
          </li>
          <li v-if="images.length" class="flex min-h-12 items-center gap-3 px-3 text-sm text-muted-foreground">
            <ImageIcon class="size-5 shrink-0" aria-hidden="true" />
            <span class="tabular">這層有 {{ images.length }} 張圖片（約 {{ formatBytes(imageBytes) }}）</span>
          </li>
          <li v-if="!folders.length && !images.length" class="px-3 py-6 text-sm text-muted-foreground">這個資料夾裡沒有資料夾或圖片。</li>
        </ul>
      </div>

      <div class="px-3 pt-4">
        <Button class="w-full" size="lg" :disabled="atRoot || loading || !entries || (!folders.length && !images.length)" @click="drive.review()">
          {{ atRoot ? '打開放漫畫的資料夾，再按這裡匯入' : `匯入「${current.name}」` }}
        </Button>
        <p v-if="!atRoot" class="mt-2 text-center text-xs text-muted-foreground">整部作品、單一卷，或放很多部作品的資料夾都可以</p>
      </div>
    </template>
  </div>
</template>
