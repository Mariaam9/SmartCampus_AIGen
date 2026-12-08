/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { conversationsApi } from '../api/conversations'
import { portalApi } from '../api/portal'
import type { ConversationSummary } from '../api/types'
import { ChatView } from '../components/ChatView'
import { Icon } from '../components/Icon'
import { Logo } from '../components/Logo'
import { ThemeToggle } from '../components/ThemeToggle'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useChatEngine, type ChatAdapter } from '../hooks/useChatEngine'

const adapter: ChatAdapter = {
  create: async () => (await conversationsApi.create()).id,
  send: (id, text) => conversationsApi.sendMessage(id, text),
  fetch: async (id) => (await conversationsApi.get(id)).messages,
}

function groupByDate(list: ConversationSummary[], labels: { today: string; week: string; older: string }) {
  const now = Date.now()
  const day = 86_400_000
  const startToday = new Date().setHours(0, 0, 0, 0)
  const groups: { label: string; items: ConversationSummary[] }[] = [
    { label: labels.today, items: [] },
    { label: labels.week, items: [] },
    { label: labels.older, items: [] },
  ]
  for (const c of list) {
    const ts = new Date(c.updatedAt).getTime()
    if (ts >= startToday) groups[0].items.push(c)
    else if (now - ts < 7 * day) groups[1].items.push(c)
    else groups[2].items.push(c)
  }
  return groups.filter((g) => g.items.length)
}

export default function CandidateChatPage() {
  const { t } = useApp()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const params = useParams()
  const [searchParams] = useSearchParams()
  const preRegistration = searchParams.get('intent') === 'preinscription'
  const routeId = params.id ? Number(params.id) : null

  const engine = useChatEngine(adapter)
  const { reset, explain } = engine
  const [history, setHistory] = useState<ConversationSummary[]>([])
  const [historyLoading, setHistoryLoading] = useState(true)
  const [historyError, setHistoryError] = useState<string | null>(null)
  const [conversationLoading, setConversationLoading] = useState(false)
  const [conversationError, setConversationError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [sidebar, setSidebar] = useState(false)
  const [profile, setProfile] = useState(false)
  const [roleCheckAttempt, setRoleCheckAttempt] = useState(0)
  const [roleCheckLoading, setRoleCheckLoading] = useState(true)
  const [roleCheckError, setRoleCheckError] = useState<string | null>(null)
  const historyRequest = useRef(0)
  const conversationRequest = useRef(0)

  useEffect(() => {
    let active = true
    if (user?.role !== 'CANDIDAT') {
      setRoleCheckLoading(false)
      return () => { active = false }
    }
    setRoleCheckLoading(true)
    setRoleCheckError(null)
    void portalApi.currentUser()
      .then(({ user: currentUser }) => {
        if (!active) return
        if (currentUser.role === 'ADMIN') navigate('/admin', { replace: true })
        else if (currentUser.role === 'RESPONSABLE') navigate('/responsable', { replace: true })
        else setRoleCheckLoading(false)
      })
      .catch((error: unknown) => {
        if (!active) return
        if (error instanceof ApiError && error.status === 401) {
          setRoleCheckError(t('errSession'))
          setRoleCheckLoading(false)
          return
        }
        setRoleCheckError(error instanceof ApiError ? error.status === 0 ? t('errNetwork') : error.status === 403 ? t('accessDenied') : error.message : t('profileLoadError'))
        setRoleCheckLoading(false)
      })
    return () => { active = false }
  }, [navigate, roleCheckAttempt, t, user?.role])

  const refreshHistory = useCallback(async () => {
    const requestId = ++historyRequest.current
    setHistoryLoading(true)
    setHistoryError(null)
    try {
      const result = await conversationsApi.list()
      if (requestId === historyRequest.current) setHistory(result)
    } catch (error) {
      if (requestId === historyRequest.current) setHistoryError(explain(error, 'historyLoadError'))
    } finally {
      if (requestId === historyRequest.current) setHistoryLoading(false)
    }
  }, [explain])

  const loadConversation = useCallback(async (id: number) => {
    const requestId = ++conversationRequest.current
    setConversationLoading(true)
    setConversationError(null)
    reset(id, [])
    try {
      const conversation = await conversationsApi.get(id)
      if (requestId === conversationRequest.current) reset(conversation.id, conversation.messages)
    } catch (error) {
      if (requestId === conversationRequest.current) {
        setConversationError(error instanceof ApiError ? explain(error) : t('conversationLoadError'))
      }
    } finally {
      if (requestId === conversationRequest.current) setConversationLoading(false)
    }
  }, [explain, reset, t])

  useEffect(() => {
    if (user?.role === 'CANDIDAT') void refreshHistory()
  }, [refreshHistory, user?.role])

  // Chargement de la conversation sélectionnée (sauf si c'est celle que l'on vient de créer).
  useEffect(() => {
    if (user?.role !== 'CANDIDAT') return
    if (routeId == null) {
      conversationRequest.current += 1
      setConversationLoading(false)
      setConversationError(null)
      reset(null, [])
      return
    }
    if (!Number.isSafeInteger(routeId) || routeId <= 0) {
      conversationRequest.current += 1
      reset(null, [])
      setConversationError(t('errConversationUnavailable'))
      setConversationLoading(false)
      return
    }
    void loadConversation(routeId)
    return () => { conversationRequest.current += 1 }
  }, [routeId, loadConversation, reset, t, user?.role])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? history.filter((c) => (c.titre ?? '').toLowerCase().includes(q)) : history
  }, [history, query])
  const groups = useMemo(() => groupByDate(filtered, { today: t('today'), week: t('week'), older: t('older') }), [filtered, t])

  if (!user) return <Navigate to="/auth?tab=login" replace />
  if (user.role !== 'CANDIDAT') return <Navigate to="/" replace />
  if (roleCheckLoading) return <main className="flex min-h-screen items-center justify-center bg-background p-4 text-body-md text-on-surface-variant" role="status">{t('checkingPermissions')}</main>
  if (roleCheckError) return <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-4 text-center"><p className="max-w-md rounded-lg bg-danger-container p-4 text-body-md text-on-danger-container" role="alert">{roleCheckError}</p><button type="button" onClick={() => setRoleCheckAttempt((attempt) => attempt + 1)} className="rounded-md border border-outline px-4 py-2 font-label text-label-md">{t('retry')}</button></main>

  const onSend = async (text: string): Promise<boolean> => {
    const ok = await engine.send(text, (id) => navigate(`/chat/${id}`, { replace: true }))
    if (ok) await refreshHistory()
    return ok
  }

  const retryConversation = () => {
    if (routeId !== null && Number.isSafeInteger(routeId) && routeId > 0) void loadConversation(routeId)
  }

  const initials = `${user.prenom?.[0] ?? ''}${user.nom?.[0] ?? ''}`.toUpperCase() || 'U'
  const fullName = `${user.prenom} ${user.nom}`.trim()

  const newChat = () => { setSidebar(false); navigate('/chat') }

  const sidebarEl = (
    <aside className="flex h-full w-72 shrink-0 flex-col justify-between border-e border-outline-variant bg-surface p-3 lg:w-64">
      <div className="flex min-h-0 flex-col gap-3">
        <div className="flex items-center justify-between px-2 py-1.5">
          <div className="flex items-center gap-2"><Logo size={28} /><span className="font-title text-title-md text-on-surface">SmartCampus</span></div>
        </div>
        <button type="button" onClick={newChat} className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-3 py-2 font-label text-label-lg text-on-primary hover:opacity-95">
          <Icon name="add" size={18} />{t('newChat')}
        </button>
        <div className="relative flex items-center">
          <Icon name="search" size={16} className="pointer-events-none absolute start-2.5 text-on-surface-variant" />
          <input
            type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('search')}
            className="w-full rounded-md border border-outline-variant bg-surface-container-low py-1.5 pe-2.5 ps-8 text-body-sm placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>
        <nav className="mt-1 flex min-h-0 flex-col gap-4 overflow-y-auto" aria-label={t('history')}>
          {historyLoading && <p className="px-2 text-body-sm text-on-surface-variant" role="status">{t('historyLoading')}</p>}
          {historyError && (
            <div className="flex flex-col gap-2 px-2 text-body-sm text-danger" role="alert">
              <span>{historyError}</span>
              <button type="button" onClick={() => void refreshHistory()} className="self-start rounded-md border border-outline px-3 py-1.5 font-label text-label-md text-on-surface hover:bg-surface-container">{t('retry')}</button>
            </div>
          )}
          {!historyLoading && !historyError && groups.length === 0 && <p className="px-2 text-body-sm text-on-surface-variant">{t('noConversations')}</p>}
          {groups.map((g) => (
            <div key={g.label} className="flex flex-col gap-1">
              <span className="px-2 font-label text-label-md text-on-surface-variant">{g.label}</span>
              {g.items.map((c) => (
                <button
                  key={c.id} type="button"
                  onClick={() => { setSidebar(false); navigate(`/chat/${c.id}`) }}
                  className={`truncate rounded-md px-2.5 py-2 text-start font-body text-body-sm ${
                    c.id === routeId ? 'bg-surface-container font-medium text-on-surface' : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                  }`}
                >
                  {c.titre || t('untitled')}
                </button>
              ))}
            </div>
          ))}
        </nav>
      </div>

      <div className="flex flex-col gap-1 border-t border-outline-variant pt-3">
        <button type="button" onClick={() => { setSidebar(false); setProfile(true) }} className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-body-sm text-on-surface hover:bg-surface-container">
          <Icon name="person" size={16} className="text-on-surface-variant" />{t('profile')}
        </button>
        <button type="button" onClick={() => { logout(); navigate('/') }} className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-body-sm text-danger hover:bg-danger-container">
          <Icon name="logout" size={16} />{t('logout')}
        </button>
        <div className="mt-1 flex items-center gap-2.5 px-2 py-1.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary font-label text-label-md text-on-primary">{initials}</div>
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-label text-label-lg leading-tight text-on-surface">{fullName}</span>
            <span className="font-label text-label-md text-on-surface-variant">{t('candidate')}</span>
          </div>
        </div>
      </div>
    </aside>
  )

  const title = history.find((c) => c.id === routeId)?.titre || t('newChat')

  return (
    <div className="flex h-screen">
      {/* Sidebar : fixe en ≥lg, tiroir en dessous */}
      <div className="hidden lg:block">{sidebarEl}</div>
      {sidebar && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          {sidebarEl}
          <div className="flex-1 bg-black/40" onClick={() => setSidebar(false)} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-outline-variant bg-surface px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button type="button" onClick={() => setSidebar(true)} aria-label={t('menu')} className="rounded-md p-1.5 text-on-surface hover:bg-surface-container lg:hidden">
              <Icon name="menu" />
            </button>
            <h1 className="truncate font-title text-title-md text-on-surface">{title}</h1>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle withLabel />
            <button type="button" onClick={() => setProfile((p) => !p)} className="inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface px-3 py-1.5 font-label text-label-md text-on-surface hover:bg-surface-container">
              <Icon name="dock_to_left" size={16} /><span className="hidden sm:inline">{t('myProfile')}</span>
            </button>
          </div>
        </header>

        {preRegistration && <p role="status" className="border-b border-outline-variant bg-secondary-container px-4 py-2 text-body-sm text-on-secondary-container">{t('preRegistrationChatPending')}</p>}
        <div className="flex min-h-0 flex-1">
          <ChatView
            messages={engine.messages}
            sending={engine.sending}
            loadingConversation={conversationLoading}
            checkingAssistant={engine.checkingAssistant}
            canCheckAssistant={engine.canCheckAssistant}
            conversationKey={`candidate:${routeId ?? 'new'}`}
            error={conversationError ?? engine.error}
            notice={engine.notice}
            greeting={t('chatEmptyCandidate', { name: user.prenom })}
            onSend={onSend}
            onCheckAssistant={() => void engine.checkForAssistant()}
            onRetryConversation={conversationError ? retryConversation : undefined}
          />
          {profile && (
            <>
              <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setProfile(false)} />
              <aside className="fixed inset-y-0 end-0 z-40 flex w-full max-w-sm flex-col gap-4 border-s border-outline-variant bg-surface p-6 shadow-xl lg:static lg:z-auto lg:w-80 lg:max-w-none lg:shrink-0 lg:shadow-none">
                <div className="flex items-center justify-between">
                  <h2 className="font-title text-title-md text-on-surface">{t('myProfile')}</h2>
                  <button type="button" onClick={() => setProfile(false)} aria-label={t('close')} className="rounded-md p-1.5 text-on-surface-variant hover:bg-surface-container"><Icon name="close" /></button>
                </div>
                <dl className="flex flex-col gap-3 text-body-sm">
                  {[
                    [t('firstName'), user.prenom],
                    [t('lastName'), user.nom],
                    [t('email'), user.email],
                    [t('phone'), (user as { telephone?: string | null }).telephone ?? '—'],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-md border border-outline-variant bg-surface-container-low p-3">
                      <dt className="font-label text-label-md text-on-surface-variant">{k}</dt>
                      <dd className="mt-0.5 break-all text-on-surface">{v}</dd>
                    </div>
                  ))}
                </dl>
              </aside>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
