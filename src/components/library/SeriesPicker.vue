<script setup lang="ts">
// 選作品：打一個新名字，或點書架上已有的作品（同名就會併進那部）
import { CheckIcon } from '@lucide/vue'
import { computed } from 'vue'
import { Input } from '@/components/ui/input'
import { seriesKey } from '@/lib/naming'

export interface SeriesOption {
  id: string
  title: string
  count: number
}

const name = defineModel<string>({ required: true })
const props = withDefaults(defineProps<{ options: SeriesOption[]; allowNew?: boolean }>(), { allowNew: true })

const selectedKey = computed(() => seriesKey(name.value))
</script>

<template>
  <div class="flex min-h-0 flex-col gap-3">
    <Input v-if="props.allowNew" v-model="name" class="h-11" placeholder="作品名，例如：葬送的芙莉蓮" aria-label="作品名" />
    <template v-if="options.length">
      <p v-if="props.allowNew" class="text-sm text-muted-foreground">或放進書架上已有的作品</p>
      <ul class="-mx-1 max-h-60 overflow-y-auto" role="listbox" aria-label="書架上的作品">
        <li v-for="option in options" :key="option.id">
          <button
            type="button"
            role="option"
            :aria-selected="seriesKey(option.title) === selectedKey"
            class="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left hover:bg-accent aria-selected:bg-accent"
            @click="name = option.title"
          >
            <span class="min-w-0 flex-1 truncate">{{ option.title }}</span>
            <span class="shrink-0 text-sm text-muted-foreground tabular">{{ option.count }} 本</span>
            <CheckIcon class="size-4 shrink-0" :class="seriesKey(option.title) === selectedKey ? '' : 'invisible'" aria-hidden="true" />
          </button>
        </li>
      </ul>
    </template>
  </div>
</template>
