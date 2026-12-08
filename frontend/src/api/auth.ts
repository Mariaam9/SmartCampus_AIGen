import { ApiError, KEYS, request, storage } from './client'
import type { LoginResponse, User } from './types'

export interface RegisterInput {
  prenom: string; nom: string; email: string; password: string; telephone?: string
}

export const authApi = {
  /**
   * Inscription candidat. Le jeton visiteur rattache l'historique visiteur au nouveau compte
   * (le backend « consomme » alors cette session visiteur).
   */
  register: (input: RegisterInput, visitorToken?: string | null) =>
    request<{ message: string; user: User; transferredConversations: number }>('/auth/register/candidat', {
      method: 'POST',
      body: { ...input, telephone: input.telephone || undefined },
      visitorToken,
    }),

  /**
   * Connexion. Si le jeton visiteur est refusé (expiré / déjà converti), on réessaie sans lui
   * pour ne pas bloquer la connexion.
   */
  async login(email: string, password: string, visitorToken?: string | null): Promise<LoginResponse> {
    try {
      return await request<LoginResponse>('/auth/login', { method: 'POST', body: { email, password }, visitorToken })
    } catch (e) {
      if (visitorToken && e instanceof ApiError && e.status === 401 && /visitor/i.test(e.message)) {
        return request<LoginResponse>('/auth/login', { method: 'POST', body: { email, password } })
      }
      throw e
    }
  },
}

export function loadStoredUser(): User | null {
  const raw = storage.get(KEYS.user)
  if (!raw || !storage.get(KEYS.token)) return null
  try { return JSON.parse(raw) as User } catch { return null }
}
