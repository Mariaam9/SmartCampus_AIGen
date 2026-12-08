/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ApiError, KEYS, storage } from '../api/client'
import { ensureVisitorSession, visitorApi, VISITOR_SESSION_RESET_EVENT } from '../api/visitor'
import type { ConversationSummary } from '../api/types'
import { ChatView } from '../components/ChatView'
import { Icon } from '../components/Icon'
import { Logo } from '../components/Logo'
import { ThemeToggle } from '../components/ThemeToggle'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useChatEngine, type ChatAdapter } from '../hooks/useChatEngine'

function savedConversationSelection(): { known: boolean; id: number | null } {
  if (!storage.get(KEYS.visitorToken)) return { known: false, id: null }
  try {
    const saved = JSON.parse(storage.get(KEYS.visitorChat) ?? '') as { id?: unknown }
    if (saved.id === null) return { known: true, id: null }
    if (Number.isSafeInteger(saved.id) && Number(saved.id) > 0) return { known: true, id: saved.id as number }
    return { known: false, id: null }
  } catch {
    return { known: false, id: null }
  }
}

const adapter: ChatAdapter = {
  create: async () => (await visitorApi.createConversation()).id,
  send: (id, text) => visitorApi.sendMessage(id, text),
  fetch: async (id) => (await visitorApi.getConversation(id)).messages,
}

export default function VisitorChatPage() {
  const { t } = useApp()
  const { user } = useAuth()
  const [initialSelection] = useState(savedConversationSelection)
  const preferredSelection = useRef(initialSelection)
  const historyRequest = useRef(0)
  const conversationRequest = useRef(0)
  const selectedIdRef = useRef<number | null>(initialSelection.id)
  const selectionInitialized = useRef(initialSelection.known)
  const engine = useChatEngine(adapter)
  const reset = engine.reset
  const explain = engine.explain
  const [history, setHistory] = useState<ConversationSummary[]>([])
  const [historyLoading, setHistoryLoading] = useState(true)
  const [historyError, setHistoryError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [draftScope, setDraftScope] = useState('visitor:new')
  const [conversationLoading, setConversationLoading] = useState(false)
  const [conversationError, setConversationError] = useState<string | null>(null)
  const [sessionNotice, setSessionNotice] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const selectConversation = useCallback((id: number | null) => {
    selectionInitialized.current = true
    selectedIdRef.current = id
    setSelectedId(id)
  }, [])

  const loadHistory = useCallback(async (preferred: number | null) => {
    const requestId = ++historyRequest.current
    setHistoryLoading(true)
    setHistoryError(null)
    let sessionReady = false
    try {
      await ensureVisitorSession()
      sessionReady = true
      const result = await visitorApi.listConversations()
      if (requestId !== historyRequest.current) return
      setHistory(result)
      const activePreference = selectionInitialized.current ? selectedIdRef.current : preferred
      const selected = activePreference === null && selectionInitialized.current
        ? null
        : result.find((conversation) => conversation.id === activePreference)?.id ?? result[0]?.id ?? null
      selectionInitialized.current = true
      selectedIdRef.current = selected
      setSelectedId(selected)
      if (selected !== null) setDraftScope(`visitor:${selected}`)
      if (selected === null) reset(null, [])
      storage.set(KEYS.visitorChat, JSON.stringify({ id: selected }))
    } catch (error) {
      if (requestId !== historyRequest.current) return
      setHistory([])
      selectConversation(null)
      setHistoryError(sessionReady ? explain(error, 'historyLoadError') : t('visitorSessionCreateError'))
      reset(null, [])
    } finally {
      if (requestId === historyRequest.current) setHistoryLoading(false)
    }
  }, [explain, reset, selectConversation, t])

  useEffect(() => {
    void loadHistory(preferredSelection.current.id)
  }, [loadHistory])

  useEffect(() => {
    const handleSessionReset = (event: Event) => {
      const detail = (event as CustomEvent<{ willRetry?: boolean }>).detail
      setSessionNotice(t('visitorSessionExpired'))
      setHistory([])
      selectConversation(null)
      reset(null, [])
      if (!detail?.willRetry) void loadHistory(null)
    }
    window.addEventListener(VISITOR_SESSION_RESET_EVENT, handleSessionReset)
    return () => window.removeEventListener(VISITOR_SESSION_RESET_EVENT, handleSessionReset)
  }, [reset, loadHistory, selectConversation, t])

  useEffect(() => {
    const requestId = ++conversationRequest.current
    setConversationError(null)
    if (selectedId === null) {
      reset(null, [])
      setConversationLoading(false)
      storage.set(KEYS.visitorChat, JSON.stringify({ id: null }))
      return
    }

    setConversationLoading(true)
    reset(selectedId, [])
    storage.set(KEYS.visitorChat, JSON.stringify({ id: selectedId }))
    void visitorApi.getConversation(selectedId)
      .then((conversation) => {
        if (requestId === conversationRequest.current) reset(conversation.id, conversation.messages)
      })
      .catch((error: unknown) => {
        if (requestId !== conversationRequest.current) return
        if (error instanceof ApiError && error.status === 404) {
          setConversationError(t('errConversationUnavailable'))
        } else if (error instanceof ApiError && error.status === 401) {
          setConversationError(t('visitorSessionExpired'))
        } else setConversationError(explain(error, 'conversationLoadError'))
      })
      .finally(() => {
        if (requestId === conversationRequest.current) setConversationLoading(false)
      })
    return () => { conversationRequest.current += 1 }
  }, [selectedId, explain, reset, t])

  const retryConversation = () => {
    if (selectedId !== null) {
      const requestId = ++conversationRequest.current
      setConversationError(null)
      setConversationLoading(true)
      void visitorApi.getConversation(selectedId)
        .then((conversation) => {
          if (requestId === conversationRequest.current) reset(conversation.id, conversation.messages)
        })
        .catch((error: unknown) => {
          if (requestId === conversationRequest.current) setConversationError(error instanceof ApiError ? explain(error) : t('conversationLoadError'))
        })
        .finally(() => { if (requestId === conversationRequest.current) setConversationLoading(false) })
    }
  }

  const startNewConversation = () => {
    setSidebarOpen(false)
    setSessionNotice(null)
    selectConversation(null)
    reset(null, [])
  }

  const onSend = async (text: string): Promise<boolean> => {
    let savedId: number | null = null
    const saved = await engine.send(text, (id) => {
      savedId = id
      setDraftScope(`visitor:${id}`)
      setSessionNotice(null)
      selectConversation(id)
    })
    if (saved) await loadHistory(selectedIdRef.current ?? savedId ?? selectedId)
    return saved
  }

  if (user?.role === 'CANDIDAT') return <Navigate to="/chat" replace />

  const historyPanel = (
    <aside className="flex h-full w-72 shrink-0 flex-col gap-3 border-e border-outline-variant bg-surface p-3 lg:w-64">
      <div className="flex items-center gap-2 px-2 py-1.5">
        <Logo size={28} />
        <span className="font-title text-title-md text-on-surface">{t('appName')}</span>
      </div>
      <button type="button" onClick={startNewConversation} className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-3 py-2 font-label text-label-lg text-on-primary hover:opacity-95">
        <Icon name="add" size={18} />{t('newChat')}
      </button>
      <h2 className="px-2 pt-2 font-label text-label-md text-on-surface-variant">{t('history')}</h2>
      <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto" aria-label={t('history')}>
        {historyLoading && <p className="px-2 py-2 text-body-sm text-on-surface-variant" role="status">{t('loading')}</p>}
        {historyError && (
          <div className="flex flex-col gap-2 px-2 py-2 text-body-sm text-danger" role="alert">
            <span>{historyError}</span>
            <button type="button" onClick={() => void loadHistory(selectedId)} className="self-start rounded-md border border-outline px-3 py-1.5 font-label text-label-md text-on-surface hover:bg-surface-container">{t('retry')}</button>
          </div>
        )}
        {!historyLoading && !historyError && history.length === 0 && <p className="px-2 py-2 text-body-sm text-on-surface-variant">{t('noConversations')}</p>}
        {history.map((conversation) => (
          <button
            key={conversation.id}
            type="button"
            onClick={() => { setSidebarOpen(false); setDraftScope(`visitor:${conversation.id}`); selectConversation(conversation.id) }}
            className={`truncate rounded-md px-2.5 py-2 text-start font-body text-body-sm ${conversation.id === selectedId ? 'bg-surface-container font-medium text-on-surface' : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'}`}
          >
            {conversation.titre || t('untitled')}
          </button>
        ))}
      </nav>
      <p className="border-t border-outline-variant px-2 pt-3 text-body-sm text-on-surface-variant">{t('visitorHistoryHint')}</p>
    </aside>
  )

  return (
    <div className="flex h-screen min-h-screen">
      <div className="hidden lg:block">{historyPanel}</div>
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          {historyPanel}
          <button type="button" aria-label={t('close')} className="flex-1 bg-black/40" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-b border-outline-variant bg-primary-container px-4 py-2.5 text-on-primary-container sm:px-6">
          <span className="font-body text-body-sm font-medium">{t('visitorBanner')}</span>
          <Link to="/auth?tab=register" className="rounded-full bg-primary px-3 py-1 font-label text-label-md text-on-primary hover:opacity-95">{t('signup')}</Link>
          <Link to="/auth?tab=login&intent=preinscription" className="rounded-full border border-primary px-3 py-1 font-label text-label-md hover:bg-surface-container">{t('navPreRegistration')}</Link>
        </div>
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-outline-variant bg-surface px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button type="button" onClick={() => setSidebarOpen(true)} aria-label={t('menu')} className="rounded-md p-1.5 text-on-surface hover:bg-surface-container lg:hidden"><Icon name="menu" /></button>
            <Logo />
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-title text-title-md leading-tight text-on-surface">{t('appName')}</span>
              <span className="hidden font-label text-label-md text-on-surface-variant sm:block">{t('campuses')}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link to="/auth?tab=login" className="hidden shrink-0 whitespace-nowrap rounded-md border border-outline bg-surface px-4 py-2 font-label text-label-lg text-on-surface hover:bg-surface-container-low sm:inline-flex">{t('login')}</Link>
            <Link to="/auth?tab=register" className="hidden shrink-0 whitespace-nowrap rounded-md bg-primary px-4 py-2 font-label text-label-lg text-on-primary shadow-sm hover:opacity-95 md:inline-flex">{t('signup')}</Link>
          </div>
        </header>

        {sessionNotice && <p role="status" className="border-b border-outline-variant bg-warning-container px-4 py-2 text-center text-body-sm text-on-warning-container">{sessionNotice}</p>}
        <ChatView
          messages={engine.messages}
          sending={engine.sending}
          loadingConversation={conversationLoading}
          checkingAssistant={engine.checkingAssistant}
          canCheckAssistant={engine.canCheckAssistant}
          conversationKey={draftScope}
          error={conversationError ?? engine.error}
          notice={engine.notice}
          onCheckAssistant={() => void engine.checkForAssistant()}
          onSend={onSend}
        />
        {conversationError && selectedId !== null && (
          <div className="border-t border-outline-variant bg-surface px-4 py-2 text-center">
            <button type="button" onClick={retryConversation} className="rounded-md border border-outline px-3 py-1.5 font-label text-label-md text-on-surface hover:bg-surface-container">{t('retry')}</button>
          </div>
        )}
      </div>
    </div>
  )
}
