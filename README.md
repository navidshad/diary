# Diary

A personal diary web app. Write entries, tag them, dictate by voice, and read everything back.

Live: https://diary-e6890.web.app

## Features

- **Entries** — markdown-friendly text with optional title, date, and tags. List view with full-text search and date/tag filters.
- **Tags** — create, rename, delete from Settings; pick or create inline while writing.
- **Voice input**
  - **Browser** mode — free, in-browser SpeechRecognition.
  - **AI** mode — record audio, transcribe via Gemini in a Cloud Function (your Gemini API key, never sent to the client).
- **Light / dark / system theme**, persisted per user.
- **English + Farsi (فارسی)**, with `dir="auto"` so RTL/LTR is handled automatically per block.
- **Per-user data isolation** enforced by Firestore + Storage rules.

## Stack

- **Frontend**: [Nuxt 3](https://nuxt.com) (Vue 3, TypeScript), Tailwind CSS, [shadcn-vue](https://www.shadcn-vue.com/)–style primitives.
- **Backend**: Firebase — Auth (Google), Firestore, Storage, Cloud Functions, Hosting.
- **AI**: Google Gemini via `@google/genai` (server-side only).

## Project layout

```
app.vue
pages/
  index.vue          # New entry
  blog/index.vue     # Entry list
  blog/[id].vue      # Entry detail / edit
  settings.vue       # Preferences + tags
  login.vue
layouts/default.vue  # Header + nav
components/
  TagSelector.vue
  AutoDirText.vue
composables/
  useAuth.ts         # Firebase auth state
  useEntries.ts      # Entry + tag CRUD
  useSettings.ts     # User preferences
  useTheme.ts        # Light/dark/system theme
  useAi.ts           # Calls transcribe Cloud Function
  useVoice.ts        # Browser SpeechRecognition + MediaRecorder
plugins/
  firebase.client.ts # Firebase init (with emulator wiring)
  theme.client.ts    # Apply saved theme on boot
middleware/
  auth.global.ts     # Redirect unauthenticated to /login
functions/src/
  index.ts           # transcribeAudio, generateContent
firestore.rules
storage.rules
firebase.json
```

## Data model

All data lives under the signed-in user's UID:

```
users/{uid}/entries/{entryId}    { title, content, date, tagIds[], createdAt, updatedAt }
users/{uid}/tags/{tagId}         { name, color?, createdAt }
users/{uid}/private/settings     { defaultVoiceMode, languageHint, theme, geminiKeySet }
users/{uid}/secrets/gemini       { apiKey }   # write-only from client; read via Admin SDK
```

Storage paths follow the same shape: `users/{uid}/...`.

## Local development

```bash
# install
npm install
npm --prefix functions install

# Firebase config — create firebase-secrets.json at the repo root with your client config
# (gitignored). The client plugin in plugins/firebase.client.ts reads it.

# run Nuxt
npm run dev          # http://localhost:3000

# run the Firebase emulators (auth, firestore, storage, functions)
npm run emulators
```

The Firebase client plugin auto-wires emulator endpoints when running on `localhost`.

## Deploy

```bash
# build the Nuxt SSR bundle, then deploy hosting + functions + rules
npm run build
firebase deploy

# or piecemeal
firebase deploy --only hosting
firebase deploy --only functions
firebase deploy --only firestore:rules,storage
```

## Security model

- Firestore: every path under `users/{uid}/...` is gated by `request.auth.uid == uid`. The `secrets` subcollection is **client-write, server-read** (rules block client reads; only Cloud Functions read it via the Admin SDK).
- Storage: same per-user namespace, plus a 50 MB per-file write cap. Anything outside `users/{uid}/...` is implicitly denied.
- The Gemini API key is stored only in `users/{uid}/secrets/gemini` and read exclusively by the `transcribeAudio` Cloud Function.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Nuxt dev server on :3000 |
| `npm run build` | Production SSR build (`.output/`) |
| `npm run typecheck` | `vue-tsc` |
| `npm run emulators` | Firebase emulators |
| `npm run deploy` | `firebase deploy` |
| `npm --prefix functions run build` | Compile Cloud Functions TypeScript |
