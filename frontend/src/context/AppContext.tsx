/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { fr } from '../i18n'
import { storage } from '../api/client'

type Theme = 'light' | 'dark'

interface AppCtx {
  theme: Theme
  toggleTheme: () => void
  t: (key: string, vars?: Record<string, string | number>) => string
}

const Ctx = createContext<AppCtx | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => (storage.get('sc_theme') === 'dark' ? 'dark' : 'light'))
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    storage.set('sc_theme', theme)
  }, [theme])

  useEffect(() => {
    const root = document.documentElement
    root.lang = 'fr'
    root.dir = 'ltr'
    storage.remove('sc_lang')
  }, [])

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      let s = fr[key] ?? key
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v))
      return s
    },
    [],
  )

  const value = useMemo<AppCtx>(
    () => ({
      theme,
      toggleTheme: () => setTheme((x) => (x === 'dark' ? 'light' : 'dark')),
      t,
    }),
    [theme, t],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useApp must be used inside AppProvider')
  return c
}
