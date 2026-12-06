import type { Source } from '../api/types'
import { useApp } from '../context/AppContext'
import { Icon } from './Icon'

export function SourceDrawer({ source, onClose }: { source: Source | null; onClose: () => void }) {
  const { t } = useApp()
  if (!source) return null
  return (
    <>
      <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={onClose} />
      <aside className="fixed inset-y-0 end-0 z-40 flex w-full max-w-sm flex-col gap-5 border-s border-outline-variant bg-surface p-6 shadow-xl lg:static lg:z-auto lg:w-96 lg:max-w-none lg:shrink-0 lg:shadow-none">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-secondary-container text-secondary">
              <Icon name="description" size={18} />
            </div>
            <div>
              <h2 className="font-title text-title-md text-on-surface">{t('sourceTitle')}</h2>
              <p className="font-label text-label-md text-on-surface-variant">{t('sourceSub')}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label={t('close')} className="rounded-md p-1.5 text-on-surface-variant hover:bg-surface-container">
            <Icon name="close" />
          </button>
        </div>
        <div className="flex flex-col gap-1.5 rounded-md border border-outline-variant bg-surface-container-low p-3.5">
          <span className="font-label text-label-lg text-on-surface">{source.title}</span>
          <div className="flex items-center gap-2 text-label-md text-on-surface-variant">
            {source.establishment && <span>{source.establishment}</span>}
            {source.page ? <><span>·</span><span>Page {source.page}</span></> : null}
          </div>
        </div>
        {source.excerpt && (
          <div className="flex flex-col gap-2">
            <span className="font-label text-label-md uppercase tracking-wide text-on-surface-variant">{t('verified')}</span>
            <blockquote className="rounded-lg border border-outline-variant bg-surface p-4 text-body-md leading-relaxed text-on-surface">« {source.excerpt} »</blockquote>
          </div>
        )}
        {source.score != null && (
          <div className="mt-auto border-t border-outline-variant pt-4 text-body-sm text-on-surface-variant">
            {t('relevance')} : <strong className="tabular-nums text-on-surface">{Math.round(source.score * (source.score <= 1 ? 100 : 1))}%</strong>
          </div>
        )}
      </aside>
    </>
  )
}
