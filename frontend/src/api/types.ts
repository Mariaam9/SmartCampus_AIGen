export type Role = 'CANDIDAT' | 'RESPONSABLE' | 'ADMIN'
export type MessageRole = 'USER' | 'ASSISTANT' | 'SYSTEM'

export interface User {
  id: number
  email: string
  nom: string
  prenom: string
  telephone?: string | null
  role: Role
}

export interface Source {
  title: string
  page?: number | null
  establishment?: string | null
  excerpt?: string | null
  score?: number | null
}

export interface Message {
  id: number | string
  role: MessageRole
  contenu: string
  createdAt: string
  /** Optionnel : renseigné quand le service RAG renverra ses sources. */
  sources?: Source[]
}

export interface ConversationSummary {
  id: number
  titre: string | null
  createdAt: string
  updatedAt: string
  _count?: { messages: number }
}

export interface ConversationDetail extends ConversationSummary {
  messages: Message[]
}

export interface LoginResponse {
  message: string
  access_token: string
  user: User
  transferredConversations: number
}


export type ChatSendResult = Message | {
  userMessage: Message
  assistantMessage: Message
  model?: string
}
