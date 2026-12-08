import { useApp } from '../context/AppContext'
import { NotImplementedPanel } from './NotImplementedPanel'

interface Props {
  title: string
  description: string
  sections?: string[]
}

/** Read-only description of workflows whose APIs are not available yet. */
export function FeatureScaffold({ title, description, sections = [] }: Props) {
  const { t } = useApp()
  return (
    <div className="flex flex-col gap-5">
      <NotImplementedPanel title={title} description={description} />
      {sections.length > 0 && <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm sm:p-6">
        <h3 className="font-title text-title-md">{t('workflowAreas')}</h3>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">{sections.map((key) => <li key={key} className="rounded-lg border border-outline-variant bg-surface-container-low p-3 text-body-sm text-on-surface-variant">{t(key)}</li>)}</ul>
      </section>}
    </div>
  )
}
