<script setup lang="ts">
definePageMeta({ layout: false })
const { loginWithGoogle } = useAuth()
const loading = ref(false)
const error = ref<string | null>(null)

async function signIn() {
  error.value = null
  loading.value = true
  try {
    await loginWithGoogle()
    await navigateTo('/')
  } catch (e: any) {
    error.value = e?.message ?? 'Sign-in failed.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen grid place-items-center bg-muted/30">
    <div class="w-full max-w-sm rounded-2xl border bg-card p-8 shadow-sm">
      <div class="space-y-2 text-center">
        <h1 class="text-2xl font-semibold tracking-tight">Welcome to Diary</h1>
        <p class="text-sm text-muted-foreground">Sign in to start writing.</p>
      </div>
      <button
        :disabled="loading"
        class="mt-6 w-full inline-flex items-center justify-center gap-2 h-10 rounded-md border bg-background hover:bg-accent disabled:opacity-50 transition"
        @click="signIn"
      >
        <svg class="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#EA4335" d="M12 10.2v3.9h5.46c-.24 1.5-1.74 4.4-5.46 4.4-3.28 0-5.96-2.72-5.96-6.06S8.72 6.4 12 6.4c1.86 0 3.12.8 3.84 1.48l2.62-2.52C16.86 3.86 14.66 3 12 3 6.98 3 3 6.98 3 12s3.98 9 9 9c5.2 0 8.64-3.66 8.64-8.8 0-.6-.06-1.06-.16-1.6H12z" />
        </svg>
        <span>{{ loading ? 'Signing in…' : 'Continue with Google' }}</span>
      </button>
      <p v-if="error" class="mt-4 text-sm text-destructive text-center">{{ error }}</p>
    </div>
  </div>
</template>
