/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { authApi, loadStoredUser, type RegisterInput } from '../api/auth'
import { KEYS, UNAUTHORIZED_EVENT, storage } from '../api/client'
import { clearVisitorSession } from '../api/visitor'
import type { Role, User } from '../api/types'

interface AuthCtx {
  user: User | null
  /** Connexion d'un compte permanent ; le rôle retourné détermine l'espace d'arrivée. */
  login: (email: string, password: string) => Promise<Role>
  /** Inscription candidat puis connexion automatique. */
  register: (input: RegisterInput) => Promise<Role>
  logout: () => void
}

const Ctx = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => loadStoredUser())

  const logout = useCallback(() => {
    storage.remove(KEYS.token)
    storage.remove(KEYS.user)
    clearVisitorSession()
    setUser(null)
  }, [])

  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, logout)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, logout)
  }, [logout])

  const login = useCallback(async (email: string, password: string) => {
    const visitorToken = storage.get(KEYS.visitorToken)
    const res = await authApi.login(email, password, visitorToken)
    storage.set(KEYS.token, res.access_token)
    storage.set(KEYS.user, JSON.stringify(res.user))
    // La session visiteur est « convertie » (ou inutile) : on repart proprement.
    clearVisitorSession()
    setUser(res.user)
    return res.user.role
  }, [])

  const register = useCallback(
    async (input: RegisterInput) => {
      const visitorToken = storage.get(KEYS.visitorToken)
      await authApi.register(input, visitorToken)
      // Le jeton visiteur est consommé par l'inscription : on se connecte SANS lui
      // (sinon le backend répondrait 401 « converted visitor session »).
      clearVisitorSession()
      return login(input.email, input.password)
    },
    [login],
  )

  const value = useMemo(() => ({ user, login, register, logout }), [user, login, register, logout])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth must be used inside AuthProvider')
  return c
}
