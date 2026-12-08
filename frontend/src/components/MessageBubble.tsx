import { useState } from 'react'
import type { Message, Source } from '../api/types'
import { useApp } from '../context/AppContext'
import { Icon } from './Icon'
import { MessageContent } from './MessageContent'

export function UserBubble({ message }: { message: Message }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-lg rounded-be-sm bg-primary px-4 py-3 text-on-primary shadow-sm sm:max-w-lg">
        <p className="font-body text-body-md">{message.contenu}</p>
      </div>
    </div>
  )
}

export function AssistantAvatar() {
  return (
    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-on-secondary">
      <Icon name="auto_awesome" size={18} fill />
    </div>
  )
}

export function AssistantBubble({ message, onOpenSource }: { message: Message; onOpenSource: (s: Source) => void }) {
  const { t } = useApp()
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.contenu)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch { /* ignore */ }
  }

  return (
    <div className="flex items-start gap-3 sm:gap-4">
      <AssistantAvatar />
      <div className="flex min-w-0 flex-1 flex-col gap-3 text-on-surface">
        <MessageContent text={message.contenu} />
        {!!message.sources?.length && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="me-1 font-label text-label-md text-on-surface-variant">{t('sources')}</span>
            {message.sources.map((s, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onOpenSource(s)}
                className="inline-flex items-center gap-1.5 rounded-full bg-secondary-container px-3 py-1.5 font-label text-label-md text-on-secondary-container hover:opacity-90"
              >
                <Icon name="description" size={15} />
                <span>{s.title}{s.page ? ` – p.${s.page}` : ''}</span>
              </button>
            ))}
          </div>
        )}
        <div className="flex items-center gap-1 text-on-surface-variant">
          <button type="button" onClick={copy} aria-label={t('copy')} title={copied ? t('copied') : t('copy')} className="rounded-md p-1.5 hover:bg-surface-container hover:text-on-surface">
            <Icon name={copied ? 'check' : 'content_copy'} size={18} />
          </button>
          <button type="button" aria-label={t('helpful')} className="rounded-md p-1.5 hover:bg-surface-container hover:text-success">
            <Icon name="thumb_up" size={18} />
          </button>
          <button type="button" aria-label={t('improve')} className="rounded-md p-1.5 hover:bg-surface-container hover:text-danger">
            <Icon name="thumb_down" size={18} />
          </button>
        </div>
      </div>
    </div>
  )
}
