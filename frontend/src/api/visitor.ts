import { KEYS, request, storage } from './client'
import type { ConversationDetail, ConversationSummary, ChatSendResult } from './types'

export const VISITOR_SESSION_RESET_EVENT = 'sc:visitor-session-reset'

interface SessionResponse { visitorToken: string; expiresAt: string }

/** Crée (ou réutilise) la session visiteur. Le jeton brut n'est renvoyé qu'une seule fois. */
export async function ensureVisitorSession(): Promise<string> {
  const existing = storage.get(KEYS.visitorToken)
  if (existing) return existing
  const s = await request<SessionResponse>('/visitor/session', { method: 'POST' })
  storage.set(KEYS.visitorToken, s.visitorToken)
  return s.visitorToken
}

export function clearVisitorSession() {
  storage.remove(KEYS.visitorToken)
  storage.remove(KEYS.visitorChat)
}

/** Les GET de liste peuvent être rejoués après renouvellement ; les opérations liées à une conversation ne le sont pas. */
async function withSession<T>(fn: () => Promise<T>, retrySafeList = false): Promise<T> {
  await ensureVisitorSession()
  try {
    return await fn()
  } catch (e) {
    if (e instanceof Error && 'status' in e && (e as { status: number }).status === 401) {
      clearVisitorSession()
      window.dispatchEvent(new CustomEvent(VISITOR_SESSION_RESET_EVENT, { detail: { willRetry: retrySafeList } }))
      if (retrySafeList) {
        await ensureVisitorSession()
        return fn()
      }
    }
    throw e
  }
}

export const visitorApi = {
  createConversation: () =>
    withSession(() => request<ConversationSummary>('/visitor/conversations', { method: 'POST', auth: 'visitor' })),

  listConversations: () =>
    withSession(() => request<ConversationSummary[]>('/visitor/conversations', { auth: 'visitor' }), true),

  sendMessage: (conversationId: number, contenu: string) =>
    withSession(() =>
      request<ChatSendResult>(`/visitor/conversations/${conversationId}/messages`, {
        method: 'POST', auth: 'visitor', body: { contenu }, timeoutMs: 150_000,
      }),
    ),

  /** Recharge une conversation appartenant à la session visiteur courante. */
  getConversation: (conversationId: number) =>
    withSession(() =>
      request<ConversationDetail>(`/visitor/conversations/${conversationId}`, { auth: 'visitor' }),
    ),
}
