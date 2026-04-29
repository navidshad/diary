<script setup lang="ts">
import type { Entry, Tag } from '~/composables/useEntries'

const { listEntries, listTags } = useEntries()

const entries = ref<Entry[]>([])
const tags = ref<Tag[]>([])
const selectedTagId = ref<string>('')
const from = ref<string>('')
const to = ref<string>('')
const search = ref('')
const loading = ref(true)
const error = ref<string | null>(null)

async function load() {
  loading.value = true
  try {
    entries.value = await listEntries({
      tagId: selectedTagId.value || undefined,
      from: from.value || undefined,
      to: to.value || undefined,
    })
  } catch (e: any) {
    error.value = e?.message ?? 'Failed to load entries.'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  try {
    tags.value = await listTags()
  } catch {}
  await load()
})

watch([selectedTagId, from, to], load)

const tagById = computed(() => Object.fromEntries(tags.value.map((t) => [t.id, t])))

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return entries.value
  return entries.value.filter(
    (e) =>
      e.title.toLowerCase().includes(q) ||
      e.content.toLowerCase().includes(q),
  )
})

function preview(text: string) {
  return text.length > 240 ? text.slice(0, 237) + '…' : text
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-end justify-between gap-4 flex-wrap">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight">Diary</h1>
        <p class="text-sm text-muted-foreground">Your past entries.</p>
      </div>
      <NuxtLink
        to="/"
        class="inline-flex items-center justify-center h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
      >+ New</NuxtLink>
    </div>

    <div class="grid gap-3 sm:grid-cols-4">
      <input
        v-model="search"
        dir="auto"
        placeholder="Search…"
        class="h-9 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
      />
      <select
        v-model="selectedTagId"
        class="h-9 rounded-md border bg-background px-3 text-sm"
      >
        <option value="">All tags</option>
        <option v-for="t in tags" :key="t.id" :value="t.id">{{ t.name }}</option>
      </select>
      <input v-model="from" type="date" class="h-9 rounded-md border bg-background px-3 text-sm" />
      <input v-model="to" type="date" class="h-9 rounded-md border bg-background px-3 text-sm" />
    </div>

    <div v-if="loading" class="text-sm text-muted-foreground">Loading…</div>
    <div v-else-if="error" class="text-sm text-destructive">{{ error }}</div>
    <div v-else-if="!filtered.length" class="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
      No entries match. <NuxtLink to="/" class="underline">Write your first one →</NuxtLink>
    </div>
    <ul v-else class="space-y-3">
      <li v-for="e in filtered" :key="e.id">
        <NuxtLink
          :to="`/blog/${e.id}`"
          class="block rounded-xl border bg-card p-5 hover:shadow-sm transition-shadow"
        >
          <div class="flex items-start justify-between gap-4">
            <h2 dir="auto" class="font-medium leading-tight">{{ e.title || '(untitled)' }}</h2>
            <time class="text-xs text-muted-foreground shrink-0">{{ e.date }}</time>
          </div>
          <p dir="auto" class="mt-2 text-sm text-muted-foreground whitespace-pre-wrap line-clamp-3">
            {{ preview(e.content) }}
          </p>
          <div v-if="e.tagIds?.length" class="mt-3 flex flex-wrap gap-1.5">
            <span
              v-for="tid in e.tagIds"
              :key="tid"
              dir="auto"
              class="rounded-full border px-2 py-0.5 text-xs text-muted-foreground"
            >{{ tagById[tid]?.name ?? '…' }}</span>
          </div>
        </NuxtLink>
      </li>
    </ul>
  </div>
</template>
