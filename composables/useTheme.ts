type Theme = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'diary.theme'
let mediaQuery: MediaQueryList | null = null
let mqHandler: ((e: MediaQueryListEvent) => void) | null = null

function setDarkClass(dark: boolean) {
  document.documentElement.classList.toggle('dark', dark)
}

function resolve(theme: Theme) {
  if (theme === 'system') {
    setDarkClass(window.matchMedia('(prefers-color-scheme: dark)').matches)
  } else {
    setDarkClass(theme === 'dark')
  }
}

export function applyTheme(theme: Theme) {
  if (!import.meta.client) return

  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {}

  if (mediaQuery && mqHandler) {
    mediaQuery.removeEventListener('change', mqHandler)
    mediaQuery = null
    mqHandler = null
  }

  resolve(theme)

  if (theme === 'system') {
    mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    mqHandler = () => resolve('system')
    mediaQuery.addEventListener('change', mqHandler)
  }
}

export function initThemeFromCache() {
  if (!import.meta.client) return
  let cached: Theme | null = null
  try {
    cached = localStorage.getItem(STORAGE_KEY) as Theme | null
  } catch {}
  applyTheme(cached ?? 'system')
}
