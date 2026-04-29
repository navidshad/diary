<script setup lang="ts">
import type { Tag } from '~/composables/useEntries'

const props = defineProps<{
  tags: Tag[]
  selectedIds: string[]
}>()

const emit = defineEmits<{
  toggle: [id: string]
  create: [name: string]
}>()

const open = ref(false)
const search = ref('')
const inputEl = ref<HTMLInputElement>()

const filtered = computed(() => {
  const q = search.value.toLowerCase()
  return q ? props.tags.filter((t) => t.name.toLowerCase().includes(q)) : props.tags
})

const canCreate = computed(() => {
  const q = search.value.trim()
  return q && !props.tags.some((t) => t.name.toLowerCase() === q.toLowerCase())
})

function toggle(id: string) {
  emit('toggle', id)
}

function create() {
  const name = search.value.trim()
  if (!name) return
  emit('create', name)
  search.value = ''
  inputEl.value?.focus()
}

function onClickAway() {
  if (open.value) open.value = false
}

const selectedTags = computed(() => props.tags.filter((t) => props.selectedIds.includes(t.id)))
</script>

<template>
  <div class="relative">
    <!-- Selected tags -->
    <div v-if="selectedTags.length" class="mb-2 flex flex-wrap gap-1.5">
      <span
        v-for="t in selectedTags"
        :key="t.id"
        dir="auto"
        class="inline-flex items-center gap-1.5 rounded-full bg-primary text-primary-foreground px-3 py-1 text-xs"
      >
        {{ t.name }}
        <button
          type="button"
          class="ml-0.5 hover:opacity-70"
          @click.prevent="toggle(t.id)"
        >✕</button>
      </span>
    </div>

    <!-- Search input -->
    <div class="relative">
      <input
        ref="inputEl"
        v-model="search"
        type="text"
        dir="auto"
        placeholder="Search or create tag…"
        class="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        @focus="open = true"
        @keydown.enter.prevent="canCreate ? create() : undefined"
        @click.outside="onClickAway"
      />

      <!-- Dropdown -->
      <div
        v-if="open"
        class="absolute top-full left-0 right-0 mt-1 z-50 rounded-md border bg-card shadow-lg overflow-hidden"
      >
        <!-- Tag list -->
        <div v-if="filtered.length || canCreate" class="max-h-64 overflow-y-auto">
          <button
            v-for="t in filtered"
            :key="t.id"
            type="button"
            dir="auto"
            class="w-full text-left px-3 py-2 text-sm hover:bg-accent transition-colors flex items-center gap-2"
            :class="selectedIds.includes(t.id) ? 'bg-accent/50' : ''"
            @click.prevent="toggle(t.id)"
          >
            <span v-if="selectedIds.includes(t.id)" class="text-primary">✓</span>
            <span v-else class="w-4" />
            <span>{{ t.name }}</span>
          </button>

          <!-- Create new -->
          <button
            v-if="canCreate"
            type="button"
            class="w-full text-left px-3 py-2 text-sm text-primary hover:bg-accent transition-colors border-t"
            @click.prevent="create"
          >
            <span class="font-medium">+ Create "{{ search }}"</span>
          </button>
        </div>

        <!-- Empty state -->
        <div v-else class="px-3 py-8 text-center text-xs text-muted-foreground">
          No tags match. Type to create one.
        </div>
      </div>
    </div>

    <!-- Overlay to close dropdown -->
    <div
      v-if="open"
      class="fixed inset-0 z-40"
      @click="open = false"
    />
  </div>
</template>
