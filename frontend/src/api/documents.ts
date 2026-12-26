import { ApiError, KEYS, request, storage, UNAUTHORIZED_EVENT } from './client'

export type Processing = { id: number; statut: 'EN_ATTENTE' | 'EN_COURS' | 'TERMINE' | 'ECHEC'; typeOperation: string; erreur: string | null }
export type Version = { id: number; version: number; nomFichier: string; taille: string | null; traitements: Processing[] }
export type DocumentRow = { id: number; nom: string; type: string; description: string | null; etablissementId: number | null; formationId: number | null; statutPublication: 'BROUILLON' | 'PUBLIE' | 'ARCHIVE'; versions: Version[] }
const base = import.meta.env.VITE_API_BASE_URL ?? '/api'
async function upload<T>(path: string, data: FormData): Promise<T> {
  const token = storage.get(KEYS.token)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 60000)
  try {
    const response = await fetch(`${base}${path}`, { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}, body: data, signal: controller.signal })
    const result = await response.json()
    if (!response.ok) {
      if (response.status === 401) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
      throw new ApiError(response.status, Array.isArray(result.message) ? result.message.join(', ') : result.message ?? response.statusText)
    }
    return result as T
  } finally { clearTimeout(timer) }
}
export const documentsApi = {
  list: () => request<DocumentRow[]>('/documents', { auth: 'jwt' }),
  upload: (files: File[], type: string, formationId: string) => {
    const data = new FormData(); data.append('type', type)
    if (formationId) data.append('formationId', formationId)
    files.forEach(file => data.append('files', file))
    return upload<{ queued: number; failed: number; results: Array<{ status: string; error?: string }> }>('/documents/upload_files', data)
  },
  version: (id: number, file: File) => { const data = new FormData(); data.append('file', file); return upload<Version>(`/documents/${id}/versions`, data) },
  update: (id: number, body: Partial<Pick<DocumentRow, 'nom' | 'type' | 'description' | 'formationId' | 'statutPublication'>>) => request<DocumentRow>(`/documents/${id}`, { method: 'PATCH', auth: 'jwt', body }),
  retry: (id: number) => request<Processing>(`/documents/${id}/retry`, { method: 'POST', auth: 'jwt' }),
  remove: (id: number) => request(`/documents/${id}`, { method: 'DELETE', auth: 'jwt' }),
}
