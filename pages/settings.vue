<script setup lang="ts">
import type { UserSettings } from '~/composables/useSettings'
import type { Tag } from '~/composables/useEntries'

const { loadSettings, saveSettings, saveGeminiKey } = useSettings()
const { listTags, createTag, updateTag, removeTag } = useEntries()
const route = useRoute()

const tab = ref<'prefs' | 'tags'>(route.query.tab === 'tags' ? 'tags' : 'prefs')

const settings = ref<UserSettings>({
  geminiKeySet: false,
  defaultVoiceMode: 'browser',
  languageHint: 'auto',
  theme: 'system',
})
const apiKey = ref('')
const tags = ref<Tag[]>([])
const editingTagId = ref<string | null>(null)
const editingTagName = ref('')
const newTagName = ref('')
const saving = ref(false)
const message = ref<string | null>(null)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    settings.value = await loadSettings()
    tags.value = await listTags()
  } catch (e: any) {
    error.value = e?.message ?? 'Failed to load settings.'
  }
})

async function savePrefs() {
  saving.value = true
  message.value = null
  error.value = null
  try {
    await saveSettings({
      defaultVoiceMode: settings.value.defaultVoiceMode,
      languageHint: settings.value.languageHint,
      theme: settings.value.theme,
    })
    applyTheme(settings.value.theme)
    message.value = 'Preferences saved.'
  } catch (e: any) {
    error.value = e?.message ?? 'Save failed.'
  } finally {
    saving.value = false
  }
}

async function saveKey() {
  if (!apiKey.value.trim()) return
  saving.value = true
  message.value = null
  error.value = null
  try {
    await saveGeminiKey(apiKey.value.trim())
    settings.value.geminiKeySet = true
    apiKey.value = ''
    message.value = 'API key saved. It is stored securely and only used by server-side functions.'
  } catch (e: any) {
    error.value = e?.message ?? 'Failed to save key.'
  } finally {
    saving.value = false
  }
}

async function saveTagName(id: string) {
  if (!editingTagName.value.trim()) return
  saving.value = true
  message.value = null
  error.value = null
  try {
    await updateTag(id, editingTagName.value.trim())
    const idx = tags.value.findIndex((t) => t.id === id)
    if (idx >= 0) tags.value[idx].name = editingTagName.value.trim()
    editingTagId.value = null
    editingTagName.value = ''
    message.value = 'Tag updated.'
  } catch (e: any) {
    error.value = e?.message ?? 'Failed to update tag.'
  } finally {
    saving.value = false
  }
}

async function addTag() {
  const name = newTagName.value.trim()
  if (!name) return
  if (tags.value.some((t) => t.name.toLowerCase() === name.toLowerCase())) {
    newTagName.value = ''
    return
  }
  saving.value = true
  error.value = null
  message.value = null
  try {
    const id = await createTag(name)
    tags.value.push({ id, name })
    newTagName.value = ''
    message.value = 'Tag created.'
  } catch (e: any) {
    error.value = e?.message ?? 'Failed to create tag.'
  } finally {
    saving.value = false
  }
}

async function deleteTag(id: string) {
  if (!confirm('Delete this tag? It will be removed from all entries.')) return
  saving.value = true
  error.value = null
  message.value = null
  try {
    await removeTag(id)
    tags.value = tags.value.filter((t) => t.id !== id)
    message.value = 'Tag deleted.'
  } catch (e: any) {
    error.value = e?.message ?? 'Failed to delete tag.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="max-w-xl mx-auto space-y-8">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight">Settings</h1>
      <p class="text-sm text-muted-foreground">Manage your account and preferences.</p>
      <div class="mt-4 flex gap-2 border-b">
        <button
          class="pb-2 px-1 text-sm font-medium border-b-2 transition-colors"
          :class="tab === 'prefs' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'"
          @click="tab = 'prefs'"
        >Preferences</button>
        <button
          class="pb-2 px-1 text-sm font-medium border-b-2 transition-colors"
          :class="tab === 'tags' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'"
          @click="tab = 'tags'"
        >Tags</button>
      </div>
    </div>

    <section v-if="tab === 'prefs'" class="rounded-xl border bg-card p-6 space-y-4">
      <div class="flex items-center justify-between">
        <h2 class="font-medium">Gemini API key</h2>
        <span
          class="text-xs rounded-full px-2 py-0.5 border"
          :class="settings.geminiKeySet ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30' : 'text-muted-foreground'"
        >{{ settings.geminiKeySet ? 'configured' : 'not set' }}</span>
      </div>
      <p class="text-sm text-muted-foreground">
        Your key is stored in Firestore and only read by Cloud Functions when calling Gemini. It's never sent back to your browser.
        Get one at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" class="underline">aistudio.google.com</a>.
      </p>
      <div class="flex gap-2">
        <input
          v-model="apiKey"
          type="password"
          autocomplete="off"
          placeholder="AIza…"
          class="h-10 flex-1 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        <button
          :disabled="saving || !apiKey"
          class="h-10 rounded-md bg-primary px-4 text-sm text-primary-foreground hover:opacity-90 disabled:opacity-50"
          @click="saveKey"
        >Save key</button>
      </div>
    </section>

    <section class="rounded-xl border bg-card p-6 space-y-4">
      <h2 class="font-medium">Preferences</h2>

      <label class="grid gap-1.5">
        <span class="text-xs font-medium text-muted-foreground">Default voice mode</span>
        <select v-model="settings.defaultVoiceMode" class="h-10 rounded-md border bg-background px-3 text-sm">
          <option value="browser">Browser (free, in-browser)</option>
          <option value="ai">AI (Gemini, higher quality)</option>
        </select>
      </label>

      <label class="grid gap-1.5">
        <span class="text-xs font-medium text-muted-foreground">Language hint</span>
        <select v-model="settings.languageHint" class="h-10 rounded-md border bg-background px-3 text-sm">
          <option value="auto">Auto-detect</option>
          <option value="en">English</option>
          <option value="fa">Farsi (فارسی)</option>
        </select>
      </label>

      <label class="grid gap-1.5">
        <span class="text-xs font-medium text-muted-foreground">Theme</span>
        <select v-model="settings.theme" class="h-10 rounded-md border bg-background px-3 text-sm">
          <option value="system">System</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </label>

      <div class="flex justify-end">
        <button
          :disabled="saving"
          class="h-10 rounded-md bg-primary px-4 text-sm text-primary-foreground hover:opacity-90 disabled:opacity-50"
          @click="savePrefs"
        >Save</button>
      </div>
    </section>

    <section v-if="tab === 'tags'" class="space-y-6">
      <div class="rounded-xl border bg-card p-6 space-y-4">
        <div>
          <h3 class="font-medium">Create new tag</h3>
          <p class="text-xs text-muted-foreground">Add a tag to organize your entries.</p>
        </div>
        <div class="flex gap-2">
          <input
            v-model="newTagName"
            dir="auto"
            placeholder="Tag name…"
            class="h-10 flex-1 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            @keydown.enter.prevent="addTag"
          />
          <button
            :disabled="saving || !newTagName.trim()"
            class="h-10 rounded-md bg-primary px-4 text-sm text-primary-foreground hover:opacity-90 disabled:opacity-50"
            @click="addTag"
          >Add</button>
        </div>
      </div>

      <div class="rounded-xl border bg-card divide-y">
        <div v-if="!tags.length" class="p-6 text-center text-sm text-muted-foreground">
          No tags yet. Create one above to get started.
        </div>
        <div
          v-for="tag in tags"
          :key="tag.id"
          class="p-4 flex items-center justify-between gap-4 hover:bg-accent/30 transition-colors"
        >
          <div v-if="editingTagId === tag.id" class="flex items-center gap-2 flex-1">
            <input
              v-model="editingTagName"
              dir="auto"
              autofocus
              class="h-9 flex-1 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              @keydown.enter.prevent="saveTagName(tag.id)"
              @keydown.escape.prevent="editingTagId = null"
            />
            <button
              class="h-9 rounded-md bg-primary px-3 text-sm text-primary-foreground hover:opacity-90"
              @click="saveTagName(tag.id)"
            >Save</button>
            <button
              class="h-9 rounded-md border px-3 text-sm hover:bg-accent"
              @click="editingTagId = null"
            >Cancel</button>
          </div>
          <div v-else class="flex-1">
            <p dir="auto" class="text-sm font-medium">{{ tag.name }}</p>
          </div>
          <div v-if="editingTagId !== tag.id" class="flex gap-1">
            <button
              class="h-9 px-3 text-sm border rounded-md hover:bg-accent"
              @click="editingTagId = tag.id; editingTagName = tag.name"
            >Edit</button>
            <button
              class="h-9 px-3 text-sm border border-destructive text-destructive rounded-md hover:bg-destructive/10"
              @click="deleteTag(tag.id)"
            >Delete</button>
          </div>
        </div>
      </div>
    </section>

    <p v-if="message" class="text-sm text-emerald-600">{{ message }}</p>
    <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
  </div>
</template>
