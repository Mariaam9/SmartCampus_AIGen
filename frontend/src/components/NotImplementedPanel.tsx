import { useApp } from '../context/AppContext'
import { Icon } from './Icon'

export function NotImplementedPanel({ title, description }: { title: string; description?: string }) {
  const { t } = useApp()
  return (
    <section className="rounded-xl border border-outline-variant bg-surface p-6 shadow-sm sm:p-8">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-container text-on-surface-variant"><Icon name="pending" size={21} /></span>
        <div>
          <h2 className="font-title text-title-lg">{title}</h2>
          <p className="mt-2 inline-flex rounded-full bg-surface-container px-3 py-1 font-label text-label-md text-on-surface-variant">{t('notImplementedTitle')}</p>
          <p className="mt-3 max-w-2xl text-body-md text-on-surface-variant">{description ?? t('notImplementedBody')}</p>
        </div>
      </div>
    </section>
  )
}
