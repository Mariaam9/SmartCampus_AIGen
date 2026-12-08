import { request } from './client'

export type CatalogueResource = 'formations' | 'specialites' | 'programmes' | 'matieres' | 'conditions-admission' | 'prerequis' | 'tarifs'

export interface CatalogueEntry {
  id: number
  nom?: string
  code?: string
  description?: string | null
  niveau?: string | null
  duree?: string | null
  montant?: number | string
  libelle?: string
  formationId?: number
  etablissementId?: number
  statut?: string
  annee?: number | null
  modalitesPaiement?: string | null
  statutPublication?: string
  dateDebutValidite?: string | null
  dateFinValidite?: string | null
  credits?: number | null
  semestre?: number | null
  formation?: { id: number; nom: string; niveau?: string | null; etablissementId?: number }
  specialite?: { id: number; nom: string; description?: string | null; formation?: { id: number; nom: string; etablissementId: number } }
  etablissement?: { id: number; code: string; nom: string }
}

export interface ProgrammeMatiereEntry {
  programmeId: number
  matiereId: number
  semestre: number | null
  coefficient: number | null
  matiere: { id: number; code: string; nom: string; description: string | null; credits: number | null }
}

export interface CataloguePage<T> {
  data: T[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
}

/** Public read-only catalogue routes; the management routes are intentionally not called here. */
export const catalogueApi = {
  list: (resource: CatalogueResource, query: { etablissementId?: number; formationId?: number; specialiteId?: number; programmeId?: number; niveau?: string; search?: string; page?: number; limit?: number } = {}) => {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') params.set(key, String(value))
    }
    const suffix = params.size ? `?${params.toString()}` : ''
    // The Nest controller currently declares its own `api` prefix in addition to the global one.
    return request<CataloguePage<CatalogueEntry>>(`/api/${resource}${suffix}`)
  },
  get: (resource: CatalogueResource, id: number) =>
    request<CatalogueEntry>(`/api/${resource}/${id}`),
  programmeSubjects: (programmeId: number) =>
    request<ProgrammeMatiereEntry[]>(`/api/programmes/${programmeId}/matieres`),
}
