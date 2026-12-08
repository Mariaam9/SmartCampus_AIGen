import { useEffect, useRef, useState } from 'react'
import type { Message, Source } from '../api/types'
import { useApp } from '../context/AppContext'
import { AssistantBubble, UserBubble } from './MessageBubble'
import { ChatInput } from './ChatInput'
import { Icon } from './Icon'
import { SourceDrawer } from './SourceDrawer'

interface Props {
  messages: Message[]
  sending: boolean
  loadingConversation?: boolean
  checkingAssistant?: boolean
  canCheckAssistant?: boolean
  conversationKey?: string
  notice?: string | null
  error?: string | null
  greeting?: string
  onSend: (text: string) => Promise<boolean | void> | boolean | void
  onCheckAssistant?: () => void
  onRetryConversation?: () => void
}

/** Zone de chat partagée (visiteur + candidat) : accueil avec suggestions, fil de messages, saisie, tiroir de sources. */
export function ChatView({ messages, sending, loadingConversation = false, checkingAssistant = false, canCheckAssistant = false, conversationKey = 'default', notice, error, greeting, onSend, onCheckAssistant, onRetryConversation }: Props) {
  const { t } = useApp()
  const [source, setSource] = useState<Source | null>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const empty = messages.length === 0

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages.length, checkingAssistant])

  const chips = ['chip1', 'chip2', 'chip3', 'chip4'].map((k) => t(k))

  return (
    <div className="flex min-h-0 flex-1">
      <main className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col px-4 sm:px-6">
        {loadingConversation ? (
          <div className="flex flex-1 items-center justify-center gap-2 text-body-md text-on-surface-variant" role="status">
            <Icon name="progress_activity" className="animate-spin" />
            <span>{t('loadingConversation')}</span>
          </div>
        ) : empty ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-7 overflow-y-auto py-8">
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="sc-chat-emblem flex h-16 w-16 items-center justify-center rounded-2xl text-white shadow-lg">
                <Icon name="auto_awesome" size={30} fill />
              </div>
              <h1 className="max-w-xl text-balance font-display text-display-lg-mobile text-on-surface sm:text-display-lg">{greeting ?? t('heroTitle')}</h1>
              <p className="max-w-lg text-pretty font-body text-body-md text-on-surface-variant sm:text-body-lg">{t('heroSubtitle')}</p>
            </div>
            <div className="grid w-full max-w-2xl grid-cols-1 items-stretch gap-3 md:grid-cols-2">
              {chips.map((c) => (
                <button
                  key={c}
                  type="button"
                  disabled={sending || loadingConversation || checkingAssistant}
                  onClick={() => onSend(c)}
                  className="sc-catalogue-card flex min-h-[64px] items-center justify-between gap-3 rounded-lg border border-outline-variant bg-surface p-4 text-start font-body text-body-md font-medium text-on-surface shadow-sm transition-colors hover:border-primary hover:bg-surface-container-low sm:min-h-[78px]"
                >
                  <span>{c}</span>
                  <Icon name="arrow_forward" size={18} className="shrink-0 text-on-surface-variant" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col gap-6 overflow-y-auto py-8">
            {messages.map((m) =>
              m.role === 'USER' ? (
                <UserBubble key={m.id} message={m} />
              ) : m.role === 'ASSISTANT' ? (
                <AssistantBubble key={m.id} message={m} onOpenSource={setSource} />
              ) : null,
            )}
            {notice && (
              <div className="flex flex-wrap items-center gap-3 rounded-md bg-surface-container px-3 py-2 text-body-sm text-on-surface-variant" role="status">
                <span className="flex min-w-0 flex-1 items-start gap-2"><Icon name="info" size={16} className="mt-0.5 shrink-0" />{notice}</span>
                {canCheckAssistant && onCheckAssistant && (
                  <button type="button" onClick={onCheckAssistant} disabled={checkingAssistant} className="shrink-0 rounded-md border border-outline bg-surface px-3 py-1.5 font-label text-label-md text-on-surface hover:bg-surface-container-low disabled:opacity-60">
                    {checkingAssistant ? t('checkingForReply') : t('checkForReply')}
                  </button>
                )}
              </div>
            )}
            <div ref={bottom} />
          </div>
        )}

        {error && (
          <p role="alert" className="mb-2 flex items-center gap-2 rounded-md bg-danger-container px-3 py-2 text-body-sm text-on-danger-container">
          <Icon name="error" size={16} />{error}
          {onRetryConversation && <button type="button" onClick={onRetryConversation} className="ms-auto shrink-0 rounded-md border border-outline px-3 py-1 font-label text-label-md text-on-surface hover:bg-surface-container">{t('retry')}</button>}
          </p>
        )}

        <div className="flex flex-col gap-2 bg-background pb-3 pt-2">
          <ChatInput
            large={empty}
            disabled={sending || loadingConversation || checkingAssistant}
            placeholder={empty ? t('inputHero') : t('inputFollow')}
            onSend={onSend}
            scope={conversationKey}
            footer={<span className="inline-flex items-center gap-1.5"><Icon name="info" size={16} />{t('sources2026')}</span>}
          />
          <p className="text-center font-label text-label-md text-on-surface-variant">{t('disclaimer')}</p>
        </div>
      </main>
      <SourceDrawer source={source} onClose={() => setSource(null)} />
    </div>
  )
}
