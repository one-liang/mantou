<script setup lang="ts">
// 設定：深淺色、翻頁動畫、預設閱讀方式、儲存空間
import { ref, watch } from 'vue'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { formatBytes } from '@/lib/format'
import { requestPersistentStorage, storageEstimate } from '@/storage/library'
import { useSettings } from '@/stores/settings'

const open = defineModel<boolean>('open', { required: true })
const store = useSettings()
const storage = ref<{ usage: number; quota: number } | null>(null)
const persisted = ref<boolean | null>(null)

watch(open, async (isOpen) => {
  if (!isOpen) return
  storage.value = await storageEstimate()
  persisted.value = navigator.storage?.persisted ? await navigator.storage.persisted() : null
})

async function askPersist() {
  persisted.value = await requestPersistentStorage()
}

const version = __APP_VERSION__
</script>

<template>
  <Sheet v-model:open="open">
    <SheetContent side="right" class="w-full gap-0 overflow-y-auto sm:max-w-md">
      <SheetHeader class="px-6 pt-6">
        <SheetTitle class="text-lg">設定</SheetTitle>
        <SheetDescription>設定存在這台裝置上。</SheetDescription>
      </SheetHeader>

      <div class="flex flex-col divide-y divide-border px-6">
        <div class="py-5">
          <Label class="mb-3 block text-sm font-medium">外觀</Label>
          <ToggleGroup v-model="store.settings.theme" type="single" variant="outline" class="w-full" aria-label="外觀">
            <ToggleGroupItem value="dark" class="h-11 flex-1">深色</ToggleGroupItem>
            <ToggleGroupItem value="light" class="h-11 flex-1">淺色</ToggleGroupItem>
            <ToggleGroupItem value="system" class="h-11 flex-1">跟系統</ToggleGroupItem>
          </ToggleGroup>
        </div>

        <div class="flex items-center justify-between gap-4 py-5">
          <div>
            <Label for="page-animation" class="text-sm font-medium">翻頁動畫</Label>
            <p class="mt-1 text-sm text-muted-foreground">
              {{ store.prefersReducedMotion ? '系統開了「減少動態效果」，目前不會播放。' : '像 Google Play 圖書那樣的 3D 捲頁，關掉翻頁會更快。' }}
            </p>
          </div>
          <Switch id="page-animation" v-model="store.settings.pageAnimation" />
        </div>

        <div class="py-5">
          <Label class="mb-1 block text-sm font-medium">新書預設的閱讀方式</Label>
          <p class="mb-3 text-sm text-muted-foreground">每本書在閱讀器裡另外調整，會記住自己的設定。</p>
          <ToggleGroup v-model="store.settings.defaultMode" type="single" variant="outline" class="w-full" aria-label="閱讀模式">
            <ToggleGroupItem value="paged" class="h-11 flex-1">一頁一頁翻</ToggleGroupItem>
            <ToggleGroupItem value="scroll" class="h-11 flex-1">直向捲動</ToggleGroupItem>
          </ToggleGroup>
          <ToggleGroup v-model="store.settings.defaultDirection" type="single" variant="outline" class="mt-2 w-full" aria-label="翻頁方向">
            <ToggleGroupItem value="rtl" class="h-11 flex-1">右往左（日漫）</ToggleGroupItem>
            <ToggleGroupItem value="ltr" class="h-11 flex-1">左往右</ToggleGroupItem>
          </ToggleGroup>
        </div>

        <div class="py-5">
          <Label class="mb-1 block text-sm font-medium">儲存空間</Label>
          <p v-if="storage" class="text-sm text-muted-foreground tabular">
            已用 {{ formatBytes(storage.usage) }}，這個瀏覽器最多可用約 {{ formatBytes(storage.quota) }}
          </p>
          <p v-if="persisted === true" class="mt-2 text-sm text-muted-foreground">已設定為永久保存，瀏覽器不會自動清掉你的漫畫。</p>
          <div v-else-if="persisted === false" class="mt-2 text-sm text-muted-foreground">
            瀏覽器空間不足時可能會清掉資料。把 Mantou 加到主畫面後，
            <button type="button" class="font-medium text-foreground underline underline-offset-4" @click="askPersist">申請永久保存</button>
            會比較容易成功。
          </div>
        </div>

        <p class="py-5 text-xs text-muted-foreground tabular">Mantou 饅頭 v{{ version }}</p>
      </div>
    </SheetContent>
  </Sheet>
</template>
