<script setup lang="ts">
import type { Entry, Tag } from '~/composables/useEntries'

const route = useRoute()
const id = computed(() => String(route.params.id))
const { getEntry, removeEntry, updateEntry, listTags } = useEntries()

const entry = ref<Entry | null>(null)
const tags = ref<Tag[]>([])
const loading = ref(true)
const editing = ref(false)
const error = ref<string | null>(null)

const draft = reactive({ title: '', content: '', date: '', tagIds: [] as string[] })

async function load() {
  loading.value = true
  try {
    entry.value = await getEntry(id.value)
    tags.value = await listTags()
    if (entry.value) {
      draft.title = entry.value.title
      draft.content = entry.value.content
      draft.date = entry.value.date
      draft.tagIds = [...entry.value.tagIds]
    }
  } catch (e: any) {
    error.value = e?.message ?? 'Failed to load.'
  } finally {
    loading.value = false
  }
}

onMounted(load)

const tagById = computed(() => Object.fromEntries(tags.value.map((t) => [t.id, t])))

function toggleDraftTag(tid: string) {
  const i = draft.tagIds.indexOf(tid)
  if (i >= 0) draft.tagIds.splice(i, 1)
  else draft.tagIds.push(tid)
}

async function save() {
  if (!entry.value) return
  await updateEntry(entry.value.id, {
    title: draft.title.trim(),
    content: draft.content.trim(),
    date: draft.date,
    tagIds: draft.tagIds,
  })
  Object.assign(entry.value, draft)
  editing.value = false
}

async function destroy() {
  if (!entry.value) return
  if (!confirm('Delete this entry?')) return
  await removeEntry(entry.value.id)
  await navigateTo('/blog')
}
</script>

<template>
  <div class="max-w-2xl mx-auto space-y-6">
    <div v-if="loading" class="text-sm text-muted-foreground">Loading…</div>
    <div v-else-if="error" class="text-sm text-destructive">{{ error }}</div>
    <template v-else-if="entry">
      <div class="flex items-start justify-between gap-4">
        <div class="space-y-1">
          <time class="text-xs text-muted-foreground">{{ entry.date }}</time>
          <h1 v-if="!editing" dir="auto" class="text-2xl font-semibold tracking-tight">
            {{ entry.title || '(untitled)' }}
          </h1>
          <input
            v-else
            v-model="draft.title"
            dir="auto"
            class="h-10 w-full rounded-md border bg-background px-3 text-lg outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div class="flex gap-2">
          <button
            v-if="!editing"
            class="h-9 rounded-md border px-3 text-sm hover:bg-accent"
            @click="editing = true"
          >Edit</button>
          <button
            v-else
            class="h-9 rounded-md bg-primary text-primary-foreground px-3 text-sm hover:opacity-90"
            @click="save"
          >Save</button>
          <button
            class="h-9 rounded-md border border-destructive text-destructive px-3 text-sm hover:bg-destructive/10"
            @click="destroy"
          >Delete</button>
        </div>
      </div>

      <div v-if="editing" class="space-y-3">
        <input v-model="draft.date" type="date" class="h-10 rounded-md border bg-background px-3 text-sm" />
        <textarea
          v-model="draft.content"
          dir="auto"
          rows="14"
          class="w-full rounded-xl border bg-card p-4 text-base leading-relaxed outline-none resize-y"
        />
        <div class="flex flex-wrap gap-2">
          <button
            v-for="t in tags"
            :key="t.id"
            type="button"
            dir="auto"
            class="rounded-full border px-3 py-1 text-xs"
            :class="draft.tagIds.includes(t.id) ? 'bg-primary text-primary-foreground border-primary' : 'hover:bg-accent'"
            @click="toggleDraftTag(t.id)"
          >{{ t.name }}</button>
        </div>
      </div>

      <article v-else class="rounded-xl border bg-card p-6">
        <AutoDirText :text="entry.content" />
        <div v-if="entry.tagIds?.length" class="mt-6 flex flex-wrap gap-1.5 border-t pt-4">
          <span
            v-for="tid in entry.tagIds"
            :key="tid"
            dir="auto"
            class="rounded-full border px-2 py-0.5 text-xs text-muted-foreground"
          >{{ tagById[tid]?.name ?? '…' }}</span>
        </div>
      </article>
    </template>
  </div>
</template>
