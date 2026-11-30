<script setup lang="ts">
// 閱讀器裡的設定：這本書的模式與方向，加上全域的翻頁動畫
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { ReaderSettings } from '@/storage/library'
import { useSettings } from '@/stores/settings'

const open = defineModel<boolean>('open', { required: true })
const settings = defineModel<ReaderSettings>('settings', { required: true })
const store = useSettings()

function update<K extends keyof ReaderSettings>(key: K, value: unknown) {
  if (value) settings.value = { ...settings.value, [key]: value }
}
</script>

<template>
  <Sheet v-model:open="open">
    <SheetContent side="bottom" class="mx-auto max-w-xl rounded-t-2xl border-x px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <SheetHeader class="px-0">
        <SheetTitle>閱讀設定</SheetTitle>
        <SheetDescription>模式和方向只套用在這本書，下次打開會記得。</SheetDescription>
      </SheetHeader>
      <div class="flex flex-col gap-5">
        <div>
          <Label class="mb-2 block text-sm font-medium">閱讀模式</Label>
          <ToggleGroup :model-value="settings.mode" type="single" variant="outline" class="w-full" aria-label="閱讀模式" @update:model-value="(v) => update('mode', v)">
            <ToggleGroupItem value="paged" class="h-11 flex-1">一頁一頁翻</ToggleGroupItem>
            <ToggleGroupItem value="scroll" class="h-11 flex-1">直向捲動</ToggleGroupItem>
          </ToggleGroup>
        </div>
        <div v-if="settings.mode === 'paged'">
          <Label class="mb-2 block text-sm font-medium">翻頁方向</Label>
          <ToggleGroup :model-value="settings.direction" type="single" variant="outline" class="w-full" aria-label="翻頁方向" @update:model-value="(v) => update('direction', v)">
            <ToggleGroupItem value="rtl" class="h-11 flex-1">右往左（日漫）</ToggleGroupItem>
            <ToggleGroupItem value="ltr" class="h-11 flex-1">左往右</ToggleGroupItem>
          </ToggleGroup>
        </div>
        <div v-if="settings.mode === 'paged'" class="flex items-center justify-between gap-4">
          <div>
            <Label for="reader-animation" class="text-sm font-medium">翻頁動畫</Label>
            <p class="mt-0.5 text-sm text-muted-foreground">
              {{ store.prefersReducedMotion ? '系統開了「減少動態效果」，目前不會播放。' : '所有書共用這個設定。' }}
            </p>
          </div>
          <Switch id="reader-animation" v-model="store.settings.pageAnimation" />
        </div>
      </div>
    </SheetContent>
  </Sheet>
</template>
