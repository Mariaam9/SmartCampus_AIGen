import { request } from './client'
import type { User } from './types'

export interface EstablishmentSummary {
  id: number
  code: string
  nom: string
}

export interface AdminFormationSummary {
  id: number
  nom: string
  niveau: string | null
  duree: string | null
}

export interface ResponsableRegistration {
  email: string
  password: string
  nom: string
  prenom: string
  telephone?: string
  etablissementId: number
  fonction?: string
  service?: string
}

export interface AuthenticatedProfile {
  id: number
  email: string
  role: User['role']
}

export interface ResponsableEstablishmentProfile extends EstablishmentSummary {
  description: string | null
  logoUrl: string | null
  formations: Array<{ id: number; nom: string; niveau: string | null; duree: string | null }>
}

export interface ResponsableProfile {
  id: number
  fonction: string | null
  service: string | null
  etablissement: ResponsableEstablishmentProfile
}

export interface CurrentUserResponse {
  message: string
  user: AuthenticatedProfile
  responsable?: ResponsableProfile
}

export const portalApi = {
  adminCheck: () => request<{ message: string; user: AuthenticatedProfile }>('/auth/admin-test', { auth: 'jwt' }),
  currentUser: () => request<CurrentUserResponse>('/auth/me', { auth: 'jwt' }),
  /** Route existante : liste les établissements et formations. L'interface n'en affiche que les champs établissement. */
  establishments: () => request<Array<EstablishmentSummary & { formations?: AdminFormationSummary[] }>>('/test/database', { auth: 'jwt' }),
  createResponsable: (input: ResponsableRegistration) =>
    request<{ message: string; user: User }>('/auth/register/responsable', {
      method: 'POST',
      auth: 'jwt',
      body: input,
    }),
}
