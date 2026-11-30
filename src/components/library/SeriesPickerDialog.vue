<script setup lang="ts">
// 「移到其他作品」「併入其他作品」用的對話框
import { ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import SeriesPicker, { type SeriesOption } from './SeriesPicker.vue'

const open = defineModel<boolean>('open', { required: true })
const props = withDefaults(
  defineProps<{ title: string; description?: string; options: SeriesOption[]; allowNew?: boolean; confirmLabel?: string }>(),
  { allowNew: true, confirmLabel: '移過去' },
)
const emit = defineEmits<{ pick: [seriesTitle: string] }>()

const name = ref('')
watch(open, (isOpen) => {
  if (isOpen) name.value = ''
})

function save() {
  const clean = name.value.trim()
  if (!clean) return
  emit('pick', clean)
  open.value = false
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="sm:max-w-md">
      <form class="contents" @submit.prevent="save">
        <DialogHeader>
          <DialogTitle>{{ title }}</DialogTitle>
          <DialogDescription v-if="description">{{ description }}</DialogDescription>
        </DialogHeader>
        <SeriesPicker v-model="name" :options="props.options" :allow-new="props.allowNew" />
        <DialogFooter>
          <Button type="button" variant="ghost" @click="open = false">取消</Button>
          <Button type="submit" :disabled="!name.trim()">{{ confirmLabel }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
