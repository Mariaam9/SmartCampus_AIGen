import { request } from './client'
import type { ConversationDetail, ConversationSummary, ChatSendResult } from './types'

/** Conversations du candidat connecté (JWT). */
export const conversationsApi = {
  list: () => request<ConversationSummary[]>('/conversations', { auth: 'jwt' }),

  get: (id: number) => request<ConversationDetail>(`/conversations/${id}`, { auth: 'jwt' }),

  /** Création d'une conversation candidat avec le JWT courant. */
  create: () => request<ConversationSummary>('/conversations', { method: 'POST', auth: 'jwt' }),

  sendMessage: (id: number, contenu: string) =>
    request<ChatSendResult>(`/conversations/${id}/messages`, { method: 'POST', auth: 'jwt', body: { contenu }, timeoutMs: 150_000 }),
}
