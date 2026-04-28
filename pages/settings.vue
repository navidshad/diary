<script setup lang="ts">
import type { UserSettings } from '~/composables/useSettings'

const { loadSettings, saveSettings, saveGeminiKey } = useSettings()

const settings = ref<UserSettings>({
  geminiKeySet: false,
  defaultVoiceMode: 'browser',
  languageHint: 'auto',
  theme: 'system',
})
const apiKey = ref('')
const saving = ref(false)
const message = ref<string | null>(null)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    settings.value = await loadSettings()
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
</script>

<template>
  <div class="max-w-xl mx-auto space-y-8">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight">Settings</h1>
      <p class="text-sm text-muted-foreground">Manage your Gemini key and preferences.</p>
    </div>

    <section class="rounded-xl border bg-card p-6 space-y-4">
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

    <p v-if="message" class="text-sm text-emerald-600">{{ message }}</p>
    <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
  </div>
</template>
