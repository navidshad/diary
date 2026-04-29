export default defineNuxtPlugin(() => {
  initThemeFromCache()

  const { user, ready } = useAuth()
  const { loadSettings } = useSettings()

  watch(
    [user, ready],
    async ([u, r]) => {
      if (!r) return
      if (u) {
        try {
          const s = await loadSettings()
          applyTheme(s.theme)
        } catch {}
      } else {
        applyTheme('system')
      }
    },
    { immediate: true },
  )
})
