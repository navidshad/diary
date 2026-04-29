import { httpsCallable } from 'firebase/functions'

interface TranscribeResult {
  transcript: string
}

interface GenerateResult {
  text: string
}

export function useAi() {
  async function transcribe(blob: Blob, languageHint = 'auto'): Promise<string> {
    const { $firebase } = useNuxtApp()
    const fn = httpsCallable<
      { audioBase64: string; mimeType: string; languageHint?: string },
      TranscribeResult
    >($firebase.functions, 'transcribeAudio')
    const audioBase64 = await blobToBase64(blob)
    const res = await fn({ audioBase64, mimeType: blob.type || 'audio/webm', languageHint })
    return res.data.transcript
  }

  async function generate(prompt: string, system?: string): Promise<string> {
    const { $firebase } = useNuxtApp()
    const fn = httpsCallable<{ prompt: string; system?: string }, GenerateResult>(
      $firebase.functions,
      'generateContent',
    )
    const res = await fn({ prompt, system })
    return res.data.text
  }

  return { transcribe, generate }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      const result = reader.result as string
      resolve(result.split(',')[1] ?? '')
    }
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}
