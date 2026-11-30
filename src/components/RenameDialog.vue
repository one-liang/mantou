<script setup lang="ts">
import { ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ title: string; description?: string; value: string }>()
const emit = defineEmits<{ save: [value: string] }>()

const draft = ref(props.value)
watch(open, (isOpen) => {
  if (isOpen) draft.value = props.value
})

function save() {
  const clean = draft.value.trim()
  if (!clean) return
  emit('save', clean)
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
        <Input v-model="draft" class="h-11" autofocus aria-label="名稱" />
        <DialogFooter>
          <Button type="button" variant="ghost" @click="open = false">取消</Button>
          <Button type="submit" :disabled="!draft.trim()">儲存</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
