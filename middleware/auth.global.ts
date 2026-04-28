export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return

  const { user, ready } = useAuth()

  // Wait for first auth state resolution
  if (!ready.value) {
    await new Promise<void>((resolve) => {
      const stop = watch(ready, (v) => {
        if (v) {
          stop()
          resolve()
        }
      })
    })
  }

  const isLoginPage = to.path === '/login'

  if (!user.value && !isLoginPage) {
    return navigateTo('/login')
  }
  if (user.value && isLoginPage) {
    return navigateTo('/')
  }
})
