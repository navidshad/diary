/**
 * Two voice modes:
 *  - browser: Web Speech API. Live, free, in-browser. Chrome/Edge only.
 *  - ai: record audio, send blob to Cloud Function -> Gemini -> transcript.
 */

export type VoiceMode = 'browser' | 'ai'

export function useBrowserSpeech(lang = 'en-US') {
  const supported = ref(false)
  const listening = ref(false)
  const transcript = ref('')
  const error = ref<string | null>(null)
  let recognition: any = null

  if (import.meta.client) {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    supported.value = !!SR
    if (SR) {
      recognition = new SR()
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = lang
      recognition.onresult = (e: any) => {
        let text = ''
        for (let i = 0; i < e.results.length; i++) {
          text += e.results[i][0].transcript
        }
        transcript.value = text
      }
      recognition.onerror = (e: any) => {
        error.value = e.error || 'speech error'
        listening.value = false
      }
      recognition.onend = () => {
        listening.value = false
      }
    }
  }

  function start() {
    if (!recognition) return
    transcript.value = ''
    error.value = null
    listening.value = true
    recognition.start()
  }
  function stop() {
    if (!recognition) return
    recognition.stop()
  }
  function setLang(l: string) {
    if (recognition) recognition.lang = l
  }

  return { supported, listening, transcript, error, start, stop, setLang }
}

export function useMediaRecorder() {
  const recording = ref(false)
  const blob = ref<Blob | null>(null)
  const error = ref<string | null>(null)
  let mediaRecorder: MediaRecorder | null = null
  let chunks: Blob[] = []
  let stream: MediaStream | null = null

  async function start() {
    error.value = null
    blob.value = null
    chunks = []
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = pickMime()
      mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data)
      }
      mediaRecorder.onstop = () => {
        blob.value = new Blob(chunks, { type: mediaRecorder?.mimeType || 'audio/webm' })
        stream?.getTracks().forEach((t) => t.stop())
      }
      mediaRecorder.start()
      recording.value = true
    } catch (e: any) {
      error.value = e?.message || 'mic error'
    }
  }

  function stop() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop()
    }
    recording.value = false
  }

  return { recording, blob, error, start, stop }
}

function pickMime(): string | undefined {
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c)) return c
  }
  return undefined
}
