import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth'

const userState = () => useState<User | null>('auth.user', () => null)
const readyState = () => useState<boolean>('auth.ready', () => false)

export function useAuth() {
  const { $firebase } = useNuxtApp()
  const user = userState()
  const ready = readyState()

  if (import.meta.client && !ready.value) {
    onAuthStateChanged($firebase.auth, (u) => {
      user.value = u
      ready.value = true
    })
  }

  async function loginWithGoogle() {
    await signInWithPopup($firebase.auth, $firebase.googleProvider)
  }

  async function logout() {
    await signOut($firebase.auth)
    await navigateTo('/login')
  }

  return { user, ready, loginWithGoogle, logout }
}
