import { useCallback, useRef, useState } from 'react'
import { ApiError } from '../api/client'
import type { Message, ChatSendResult } from '../api/types'
import { useApp } from '../context/AppContext'

export interface ChatAdapter {
  create: () => Promise<number>
  send: (conversationId: number, text: string) => Promise<ChatSendResult>
  /** Lit l'historique persistant, sans déclencher de nouvelle génération. */
  fetch: (conversationId: number) => Promise<Message[]>
}

function chronological(messages: Message[]): Message[] {
  return [...messages].sort((a, b) => {
    const byDate = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    return byDate || String(a.id).localeCompare(String(b.id))
  })
}

export function useChatEngine(adapter: ChatAdapter, initial?: { id: number | null; messages: Message[] }) {
  const { t } = useApp()
  const [conversationId, setConversationId] = useState<number | null>(initial?.id ?? null)
  const [messages, setMessages] = useState<Message[]>(chronological(initial?.messages ?? []))
  const [sending, setSending] = useState(false)
  const [checkingAssistant, setCheckingAssistant] = useState(false)
  const [canCheckAssistant, setCanCheckAssistant] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const idRef = useRef<number | null>(initial?.id ?? null)
  const operationRef = useRef(0)
  const activeSendRef = useRef<number | null>(null)
  const checkingRef = useRef<number | null>(null)
  const temporaryIdRef = useRef(0)

  const reset = useCallback((id: number | null, nextMessages: Message[]) => {
    operationRef.current += 1
    activeSendRef.current = null
    checkingRef.current = null
    idRef.current = id
    setConversationId(id)
    setMessages(chronological(nextMessages))
    setSending(false)
    setCheckingAssistant(false)
    setCanCheckAssistant(false)
    setError(null)
    setNotice(null)
  }, [])

  const explain = useCallback(
    (e: unknown, fallbackKey = 'errGeneric') => {
      if (e instanceof ApiError) {
        if (e.status === 0) return t('errNetwork')
        if (e.status === 408) return t('errChatTimeout')
        if (e.status === 401) return t('errSession')
        if (e.status === 403) return t('errForbidden')
        if (e.status === 404) return t('errConversationUnavailable')
        if (e.status === 405) return t('errSendUnavailable')
        if (e.status === 400) return e.message || t('errInvalid')
      }
      return t(fallbackKey)
    },
    [t],
  )

  /** Envoie un message et traite la réponse réelle du serveur. */
  const send = useCallback(
    async (text: string, onCreated?: (id: number) => void): Promise<boolean> => {
      const content = text.trim()
      if (!content || activeSendRef.current !== null || checkingRef.current !== null) return false

      const operation = operationRef.current
      activeSendRef.current = operation
      const temporaryId = `tmp-${Date.now()}-${++temporaryIdRef.current}`
      setError(null)
      setNotice(null)
      setCanCheckAssistant(false)
      setSending(true)
      setMessages((current) => chronological([
        ...current,
        { id: temporaryId, role: 'USER', contenu: content, createdAt: new Date().toISOString() },
      ]))

      let id = idRef.current
      try {
        if (id === null) {
          id = await adapter.create()
          if (operation === operationRef.current) {
            idRef.current = id
            setConversationId(id)
          }
        }

        const saved = await adapter.send(id, content)
        if (operation === operationRef.current) {
          const received: Message[] = 'userMessage' in saved
            ? [saved.userMessage, saved.assistantMessage].filter(Boolean)
            : [saved]

          setMessages((current) => {
            const merged = new Map<string, Message>()
            for (const message of current) {
              if (message.id !== temporaryId) {
                merged.set(String(message.id), message)
              }
            }
            for (const message of received) {
              merged.set(String(message.id), message)
            }
            return chronological([...merged.values()])
          })

          const hasAssistant = received.some(
            (message) => message.role === 'ASSISTANT'
          )

          setNotice(hasAssistant ? null : t('assistantNotReady'))
          setCanCheckAssistant(!hasAssistant)
          onCreated?.(id)
        }
        return true
      } catch (e) {
        if (operation === operationRef.current) {
          setMessages((current) => current.filter((message) => message.id !== temporaryId))
          setError(explain(e))
          if (e instanceof ApiError && e.status === 408 && id !== null) {
            setCanCheckAssistant(true)
          }
        }
        return false
      } finally {
        if (activeSendRef.current === operation) activeSendRef.current = null
        if (operation === operationRef.current) setSending(false)
      }
    },
    [adapter, explain, t],
  )

  /** Vérifie une seule fois l'historique serveur ; cette reprise est un GET sans renvoi du message. */
  const checkForAssistant = useCallback(async (): Promise<boolean> => {
    const id = idRef.current
    if (id === null || checkingRef.current !== null || activeSendRef.current !== null) return false

    const operation = operationRef.current
    checkingRef.current = operation
    setCheckingAssistant(true)
    setError(null)
    try {
      const serverMessages = await adapter.fetch(id)
      if (operation !== operationRef.current || idRef.current !== id) return false

      const ordered = chronological(serverMessages)
      setMessages(ordered)
      if (ordered.some((message) => message.role === 'ASSISTANT')) {
        setNotice(null)
        setCanCheckAssistant(false)
      } else {
        setNotice(t('assistantNotReady'))
        setCanCheckAssistant(true)
      }
      return true
    } catch (e) {
      if (operation === operationRef.current) setError(explain(e))
      return false
    } finally {
      if (checkingRef.current === operation) checkingRef.current = null
      if (operation === operationRef.current) setCheckingAssistant(false)
    }
  }, [adapter, explain, t])

  return {
    conversationId,
    messages,
    sending,
    checkingAssistant,
    canCheckAssistant,
    error,
    notice,
    send,
    checkForAssistant,
    reset,
    setError,
    explain,
  }
}
