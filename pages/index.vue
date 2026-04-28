<script setup lang="ts">
import type { Tag } from '~/composables/useEntries'

const { createEntry, listTags, createTag } = useEntries()
const { transcribe } = useAi()
const browser = useBrowserSpeech()
const recorder = useMediaRecorder()

const today = new Date().toISOString().slice(0, 10)
const date = ref(today)
const title = ref('')
const content = ref('')
const tags = ref<Tag[]>([])
const selectedTagIds = ref<string[]>([])
const newTagName = ref('')
const voiceMode = ref<'browser' | 'ai'>('browser')
const lang = ref<'auto' | 'fa' | 'en'>('auto')
const saving = ref(false)
const transcribing = ref(false)
const status = ref<string | null>(null)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    const settings = await useSettings().loadSettings()
    voiceMode.value = settings.defaultVoiceMode
    lang.value = settings.languageHint
  } catch {}
  try {
    tags.value = await listTags()
  } catch (e: any) {
    error.value = e?.message ?? 'Failed to load tags.'
  }
})

const browserLang = computed(() => {
  if (lang.value === 'fa') return 'fa-IR'
  if (lang.value === 'en') return 'en-US'
  if (import.meta.client) return navigator?.language || 'en-US'
  return 'en-US'
})

watch(browserLang, (l) => browser.setLang(l))

watch(() => browser.transcript.value, (t) => {
  if (browser.listening.value && t) content.value = t
})

async function startVoice() {
  status.value = null
  error.value = null
  if (voiceMode.value === 'browser') {
    if (!browser.supported.value) {
      error.value = 'Browser speech recognition is not supported here. Switch to AI mode.'
      return
    }
    browser.setLang(browserLang.value)
    browser.start()
  } else {
    await recorder.start()
  }
}

async function stopVoice() {
  if (voiceMode.value === 'browser') {
    browser.stop()
  } else {
    recorder.stop()
    // wait one tick for blob assembly
    await nextTick()
    setTimeout(async () => {
      if (!recorder.blob.value) return
      try {
        transcribing.value = true
        status.value = 'Transcribing with Gemini…'
        const text = await transcribe(recorder.blob.value, lang.value)
        content.value = content.value ? `${content.value}\n\n${text}` : text
        status.value = null
      } catch (e: any) {
        error.value = e?.message ?? 'Transcription failed.'
        status.value = null
      } finally {
        transcribing.value = false
      }
    }, 200)
  }
}

function toggleTag(id: string) {
  const i = selectedTagIds.value.indexOf(id)
  if (i >= 0) selectedTagIds.value.splice(i, 1)
  else selectedTagIds.value.push(id)
}

async function addTag() {
  const name = newTagName.value.trim()
  if (!name) return
  if (tags.value.some((t) => t.name.toLowerCase() === name.toLowerCase())) {
    newTagName.value = ''
    return
  }
  const id = await createTag(name)
  tags.value.push({ id, name })
  selectedTagIds.value.push(id)
  newTagName.value = ''
}

async function save() {
  error.value = null
  if (!content.value.trim()) {
    error.value = 'Write something first.'
    return
  }
  saving.value = true
  try {
    const id = await createEntry({
      title: title.value.trim() || deriveTitle(content.value),
      content: content.value.trim(),
      date: date.value,
      tagIds: selectedTagIds.value,
    })
    await navigateTo(`/blog/${id}`)
  } catch (e: any) {
    error.value = e?.message ?? 'Save failed.'
  } finally {
    saving.value = false
  }
}

function deriveTitle(text: string) {
  const first = text.split('\n')[0] ?? ''
  return first.length > 60 ? first.slice(0, 57) + '…' : first
}

const recording = computed(() =>
  voiceMode.value === 'browser' ? browser.listening.value : recorder.recording.value,
)
</script>

<template>
  <div class="max-w-2xl mx-auto space-y-6">
    <div class="space-y-1">
      <h1 class="text-2xl font-semibold tracking-tight">New entry</h1>
      <p class="text-sm text-muted-foreground">Write or speak. Pick a date and tags. Save.</p>
    </div>

    <div class="grid grid-cols-2 gap-4">
      <label class="space-y-1.5">
        <span class="text-xs font-medium text-muted-foreground">Date</span>
        <input
          v-model="date"
          type="date"
          class="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
      </label>
      <label class="space-y-1.5">
        <span class="text-xs font-medium text-muted-foreground">Title (optional)</span>
        <input
          v-model="title"
          dir="auto"
          placeholder="Leave blank to auto-fill"
          class="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
      </label>
    </div>

    <div class="rounded-2xl border bg-card">
      <div class="flex items-center justify-between gap-2 border-b px-3 py-2">
        <div class="flex items-center gap-2 text-xs">
          <span class="text-muted-foreground">Voice:</span>
          <div class="inline-flex rounded-md border overflow-hidden">
            <button
              type="button"
              class="px-2.5 py-1 text-xs"
              :class="voiceMode === 'browser' ? 'bg-accent' : ''"
              @click="voiceMode = 'browser'"
            >Browser</button>
            <button
              type="button"
              class="px-2.5 py-1 text-xs border-l"
              :class="voiceMode === 'ai' ? 'bg-accent' : ''"
              @click="voiceMode = 'ai'"
            >AI</button>
          </div>
          <span class="text-muted-foreground ml-2">Lang:</span>
          <select
            v-model="lang"
            class="h-7 rounded-md border bg-background px-2 text-xs"
          >
            <option value="auto">auto</option>
            <option value="en">English</option>
            <option value="fa">فارسی</option>
          </select>
        </div>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs hover:bg-accent disabled:opacity-50"
          :class="recording ? 'bg-destructive text-destructive-foreground border-destructive hover:bg-destructive/90' : ''"
          :disabled="transcribing"
          @click="recording ? stopVoice() : startVoice()"
        >
          <span class="h-2 w-2 rounded-full" :class="recording ? 'bg-white animate-pulse' : 'bg-current'" />
          {{ recording ? 'Stop' : transcribing ? 'Transcribing…' : 'Record' }}
        </button>
      </div>
      <textarea
        v-model="content"
        dir="auto"
        rows="12"
        placeholder="Today I…"
        class="w-full bg-transparent p-4 text-base leading-relaxed outline-none resize-y"
      />
    </div>

    <div class="space-y-2">
      <span class="text-xs font-medium text-muted-foreground">Tags</span>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="t in tags"
          :key="t.id"
          type="button"
          dir="auto"
          class="rounded-full border px-3 py-1 text-xs transition-colors"
          :class="selectedTagIds.includes(t.id) ? 'bg-primary text-primary-foreground border-primary' : 'hover:bg-accent'"
          @click="toggleTag(t.id)"
        >
          {{ t.name }}
        </button>
        <div class="inline-flex items-center gap-1">
          <input
            v-model="newTagName"
            dir="auto"
            placeholder="New tag…"
            class="h-7 rounded-full border bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring w-32"
            @keydown.enter.prevent="addTag"
          />
          <button
            type="button"
            class="rounded-full border px-2 py-1 text-xs hover:bg-accent"
            @click="addTag"
          >+</button>
        </div>
      </div>
    </div>

    <div class="flex items-center justify-between">
      <p class="text-sm text-muted-foreground">{{ status }}</p>
      <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
      <button
        :disabled="saving"
        class="inline-flex items-center justify-center h-10 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
        @click="save"
      >
        {{ saving ? 'Saving…' : 'Save entry' }}
      </button>
    </div>
  </div>
</template>
