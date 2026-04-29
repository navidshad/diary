import { initializeApp, getApps } from 'firebase/app'
import { getAuth, connectAuthEmulator, GoogleAuthProvider } from 'firebase/auth'
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore'
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions'
import { getStorage, connectStorageEmulator } from 'firebase/storage'

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig().public.firebase
  const useEmulators = useRuntimeConfig().public.useEmulators

  const app = getApps().length ? getApps()[0]! : initializeApp(config)
  const auth = getAuth(app)
  const db = getFirestore(app)
  const functions = getFunctions(app)
  const storage = getStorage(app)
  const googleProvider = new GoogleAuthProvider()

  if (useEmulators && typeof window !== 'undefined') {
    // Connect once per app
    // @ts-expect-error custom flag
    if (!app._emulatorsConnected) {
      connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true })
      connectFirestoreEmulator(db, 'localhost', 8080)
      connectFunctionsEmulator(functions, 'localhost', 5001)
      connectStorageEmulator(storage, 'localhost', 9199)
      // @ts-expect-error custom flag
      app._emulatorsConnected = true
    }
  }

  return {
    provide: {
      firebase: { app, auth, db, functions, storage, googleProvider },
    },
  }
})
