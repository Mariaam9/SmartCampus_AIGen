const BASE: string = import.meta.env.VITE_API_BASE_URL ?? '/api'

export const storage = {
  get(key: string): string | null {
    try { return localStorage.getItem(key) } catch { return null }
  },
  set(key: string, value: string) {
    try { localStorage.setItem(key, value) } catch { /* ignore */ }
  },
  remove(key: string) {
    try { localStorage.removeItem(key) } catch { /* ignore */ }
  },
}

export const KEYS = {
  token: 'sc_token',
  user: 'sc_user',
  visitorToken: 'sc_visitor_token',
  visitorChat: 'sc_visitor_chat',
} as const

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type AuthMode = 'jwt' | 'visitor' | 'none'

interface Options {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  timeoutMs?: number
  body?: unknown
  auth?: AuthMode
  /** Jeton visiteur à joindre (register / login pour rattacher l'historique). */
  visitorToken?: string | null
}

export const UNAUTHORIZED_EVENT = 'sc:unauthorized'
const REQUEST_TIMEOUT_MS = 15_000

export async function request<T>(path: string, opts: Options = {}): Promise<T> {
  const headers: Record<string, string> = {}
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json'

  if (opts.auth === 'jwt') {
    const t = storage.get(KEYS.token)
    if (t) headers['Authorization'] = `Bearer ${t}`
  }
  if (opts.auth === 'visitor') {
    const v = storage.get(KEYS.visitorToken)
    if (v) headers['x-visitor-token'] = v
  }
  if (opts.visitorToken) headers['x-visitor-token'] = opts.visitorToken

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), opts.timeoutMs ?? REQUEST_TIMEOUT_MS)
  try {
    const res = await fetch(`${BASE}${path}`, {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    })

    const text = await res.text()
    let data: unknown = null
    if (text) {
      try { data = JSON.parse(text) } catch { data = text }
    }

    if (!res.ok) {
      const raw = (data as { message?: string | string[] } | null)?.message
      const message = Array.isArray(raw) ? raw.join(', ') : raw || res.statusText
      if (res.status === 401 && opts.auth === 'jwt') window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
      throw new ApiError(res.status, message)
    }
    return data as T
  } catch (e) {
    if (e instanceof ApiError) throw e
    if (e instanceof Error && e.name === 'AbortError') {
      throw new ApiError(408, 'TIMEOUT')
    }
    throw new ApiError(0, 'NETWORK')
  } finally {
    clearTimeout(timeoutId)
  }
}
