import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'

export interface UserSettings {
  geminiKeySet: boolean // never expose the key value to the client
  defaultVoiceMode: 'browser' | 'ai'
  languageHint: 'auto' | 'fa' | 'en'
  theme: 'light' | 'dark' | 'system'
}

const DEFAULTS: UserSettings = {
  geminiKeySet: false,
  defaultVoiceMode: 'browser',
  languageHint: 'auto',
  theme: 'system',
}

export function useSettings() {
  const { $firebase } = useNuxtApp()
  const { user } = useAuth()

  function settingsDoc() {
    if (!user.value) throw new Error('not authenticated')
    return doc($firebase.db, 'users', user.value.uid, 'private', 'settings')
  }

  function secretsDoc() {
    if (!user.value) throw new Error('not authenticated')
    return doc($firebase.db, 'users', user.value.uid, 'secrets', 'gemini')
  }

  async function loadSettings(): Promise<UserSettings> {
    const snap = await getDoc(settingsDoc())
    if (!snap.exists()) return { ...DEFAULTS }
    const data = snap.data() as Partial<UserSettings>
    return { ...DEFAULTS, ...data }
  }

  async function saveSettings(s: Partial<UserSettings>) {
    await setDoc(settingsDoc(), { ...s, updatedAt: serverTimestamp() }, { merge: true })
  }

  /**
   * Save the user's Gemini API key into a separate, locked-down document.
   * The frontend writes here but never reads from here — only Cloud Functions read it.
   */
  async function saveGeminiKey(apiKey: string) {
    await setDoc(secretsDoc(), { apiKey, updatedAt: serverTimestamp() })
    await saveSettings({ geminiKeySet: true })
  }

  return { loadSettings, saveSettings, saveGeminiKey }
}
