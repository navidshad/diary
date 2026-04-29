import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { setGlobalOptions } from 'firebase-functions/v2'
import { initializeApp, getApps } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { GoogleGenAI } from '@google/genai'

if (!getApps().length) initializeApp()

setGlobalOptions({ region: 'us-central1', maxInstances: 10 })

const TRANSCRIPTION_MODEL = 'gemini-2.5-flash'
const GENERATION_MODEL = 'gemini-2.5-flash'

interface RateRow {
  count: number
  windowStart: number
}

const RATE_LIMIT = { max: 60, windowMs: 60_000 } // 60 calls / minute / user

async function getApiKey(uid: string): Promise<string> {
  const db = getFirestore()
  const snap = await db.doc(`users/${uid}/secrets/gemini`).get()
  const data = snap.data()
  if (!data?.apiKey) {
    throw new HttpsError(
      'failed-precondition',
      'No Gemini API key configured. Open Settings and add your key.',
    )
  }
  return data.apiKey as string
}

async function checkRate(uid: string, op: string) {
  const db = getFirestore()
  const ref = db.doc(`users/${uid}/private/rate_${op}`)
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    const now = Date.now()
    const row = (snap.data() as RateRow | undefined) ?? { count: 0, windowStart: now }
    if (now - row.windowStart > RATE_LIMIT.windowMs) {
      tx.set(ref, { count: 1, windowStart: now })
      return
    }
    if (row.count >= RATE_LIMIT.max) {
      throw new HttpsError('resource-exhausted', 'Rate limit exceeded. Try again in a minute.')
    }
    tx.set(ref, { count: row.count + 1, windowStart: row.windowStart })
  })
}

export const transcribeAudio = onCall<{
  audioBase64: string
  mimeType: string
  languageHint?: string
}>(async (req) => {
  const uid = req.auth?.uid
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in required.')

  const { audioBase64, mimeType, languageHint } = req.data
  if (!audioBase64 || !mimeType) {
    throw new HttpsError('invalid-argument', 'audioBase64 and mimeType are required.')
  }

  await checkRate(uid, 'transcribe')
  const apiKey = await getApiKey(uid)
  const ai = new GoogleGenAI({ apiKey })

  const promptText =
    languageHint && languageHint !== 'auto'
      ? `Transcribe this audio verbatim. Language: ${languageHint}. Return only the transcript text.`
      : 'Transcribe this audio verbatim in its original language. Return only the transcript text.'

  const result = await ai.models.generateContent({
    model: TRANSCRIPTION_MODEL,
    contents: [
      {
        role: 'user',
        parts: [
          { text: promptText },
          { inlineData: { mimeType, data: audioBase64 } },
        ],
      },
    ],
  })

  const transcript = (result.text ?? '').trim()
  return { transcript }
})

export const generateContent = onCall<{ prompt: string; system?: string }>(async (req) => {
  const uid = req.auth?.uid
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in required.')

  const { prompt, system } = req.data
  if (!prompt) throw new HttpsError('invalid-argument', 'prompt is required.')

  await checkRate(uid, 'generate')
  const apiKey = await getApiKey(uid)
  const ai = new GoogleGenAI({ apiKey })

  const result = await ai.models.generateContent({
    model: GENERATION_MODEL,
    contents: prompt,
    ...(system ? { config: { systemInstruction: system } } : {}),
  })

  return { text: (result.text ?? '').trim() }
})
