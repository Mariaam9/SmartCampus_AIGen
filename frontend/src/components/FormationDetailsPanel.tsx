/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../api/client'
import { catalogueApi, type CatalogueEntry, type ProgrammeMatiereEntry } from '../api/catalogue'
import { Icon } from './Icon'
import { AcademicText, TariffCard } from './AcademicInfo'
import { useApp } from '../context/AppContext'

interface Props {
  formation: CatalogueEntry
  onClose: () => void
}

interface ProgrammePlan {
  programme: CatalogueEntry
  subjects: ProgrammeMatiereEntry[]
}

async function loadAll(resource: 'specialites' | 'programmes' | 'prerequis' | 'conditions-admission' | 'tarifs', query: { formationId?: number; specialiteId?: number }) {
  const first = await catalogueApi.list(resource, { ...query, page: 1, limit: 100 })
  if (first.pagination.totalPages <= 1) return first.data
  const rest = await Promise.all(Array.from({ length: first.pagination.totalPages - 1 }, (_, index) =>
    catalogueApi.list(resource, { ...query, page: index + 2, limit: 100 }),
  ))
  return [...first.data, ...rest.flatMap((page) => page.data)]
}

function messageFor(error: unknown, fallback: string) {
  if (error instanceof ApiError) return error.status === 0 ? fallback : error.message || fallback
  return fallback
}

export function FormationDetailsPanel({ formation, onClose }: Props) {
  const { t } = useApp()
  const dialogRef = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      dialog.close()
      document.body.style.overflow = previousOverflow
      focused?.focus({ preventScroll: true })
    }
  }, [])
  const [detail, setDetail] = useState(formation)
  const [specialties, setSpecialties] = useState<CatalogueEntry[]>([])
  const [plans, setPlans] = useState<ProgrammePlan[]>([])
  const [prerequisites, setPrerequisites] = useState<CatalogueEntry[]>([])
  const [admissionConditions, setAdmissionConditions] = useState<CatalogueEntry[]>([])
  const [tariffs, setTariffs] = useState<CatalogueEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [detailsUnavailable, setDetailsUnavailable] = useState(false)

  useEffect(() => {
    let active = true
    setDetail(formation)
    setSpecialties([])
    setPlans([])
    setPrerequisites([])
    setAdmissionConditions([])
    setTariffs([])
    setError(null)
    setDetailsUnavailable(false)
    setLoading(true)

    void (async () => {
      let publishedFormation: CatalogueEntry
      try {
        publishedFormation = await catalogueApi.get('formations', formation.id)
      } catch (reason) {
        if (active && reason instanceof ApiError && reason.status === 404) {
          setDetailsUnavailable(true)
          setLoading(false)
          return
        }
        throw reason
      }
      if (!active) return
      setDetail({ ...formation, ...publishedFormation, etablissement: publishedFormation.etablissement ?? formation.etablissement })

      const [specialtyResult, prerequisiteResult, conditionResult, tariffResult] = await Promise.allSettled([
        loadAll('specialites', { formationId: formation.id }),
        loadAll('prerequis', { formationId: formation.id }),
        loadAll('conditions-admission', { formationId: formation.id }),
        loadAll('tarifs', { formationId: formation.id }),
      ])
      if (!active) return
      const errors: unknown[] = []
      if (specialtyResult.status === 'fulfilled') setSpecialties(specialtyResult.value)
      else errors.push(specialtyResult.reason)
      if (prerequisiteResult.status === 'fulfilled') setPrerequisites(prerequisiteResult.value)
      else errors.push(prerequisiteResult.reason)
      if (conditionResult.status === 'fulfilled') setAdmissionConditions(conditionResult.value)
      else errors.push(conditionResult.reason)
      if (tariffResult.status === 'fulfilled') setTariffs(tariffResult.value)
      else errors.push(tariffResult.reason)

      if (specialtyResult.status === 'fulfilled') {
        const planResults = await Promise.allSettled(specialtyResult.value.flatMap((specialty) =>
          loadAll('programmes', { specialiteId: specialty.id }).then((programmes) =>
            Promise.all(programmes.map(async (programme) => ({
              programme,
              subjects: await catalogueApi.programmeSubjects(programme.id),
            }))),
          ),
        ))
        if (!active) return
        for (const result of planResults) {
          if (result.status === 'fulfilled') setPlans((current) => [...current, ...result.value])
          else errors.push(result.reason)
        }
      }
      if (errors.length) setError(messageFor(errors[0], t('formationDetailsLoadError')))
      setLoading(false)
    })().catch((reason: unknown) => {
      if (active) {
        setError(messageFor(reason, t('formationDetailsLoadError')))
        setLoading(false)
      }
    })

    return () => { active = false }
  }, [formation, t])

  const groupedSubjects = (subjects: ProgrammeMatiereEntry[]) => {
    const groups = new Map<number | null, ProgrammeMatiereEntry[]>()
    for (const item of subjects) groups.set(item.semestre, [...(groups.get(item.semestre) ?? []), item])
    return [...groups].sort(([left], [right]) => left === null ? 1 : right === null ? -1 : left - right)
  }

  return (
    <dialog ref={dialogRef} className="sc-formation-dialog" aria-labelledby="formation-details-title" onCancel={(event) => { event.preventDefault(); onClose() }} onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="sc-formation-dialog-content">
      <div className="sc-formation-dialog-header flex items-start justify-between gap-3">
        <div>
          <p className="font-label text-label-md text-primary">{t('formationDetails')}</p>
          <h2 id="formation-details-title" className="mt-1 font-title text-title-lg">{detail.nom}</h2>
        </div>
        <button type="button" onClick={onClose} className="sc-dialog-close" aria-label={t('close')}><Icon name="close" size={24} /></button>
      </div>
      {loading && <p role="status" className="mt-4 text-body-sm text-on-surface-variant">{t('loading')}</p>}
      {error && <p role="alert" className="mt-4 rounded-md bg-danger-container p-3 text-body-sm text-on-danger-container">{error}</p>}
      {detailsUnavailable && <p role="status" className="mt-4 rounded-md bg-warning-container p-3 text-body-sm text-on-warning-container">{t('formationDetailsUnavailable')}</p>}

      <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div><dt className="font-label text-label-md text-on-surface-variant">{t('formationId')}</dt><dd className="mt-1 text-body-md">{detail.id}</dd></div>
        {detail.code && <div><dt className="font-label text-label-md text-on-surface-variant">{t('formationCode')}</dt><dd className="mt-1 text-body-md">{detail.code}</dd></div>}
        {detail.etablissement && <div><dt className="font-label text-label-md text-on-surface-variant">{t('establishment')}</dt><dd className="mt-1 text-body-md">{detail.etablissement.code} · {detail.etablissement.nom}</dd></div>}
        {detail.niveau && <div><dt className="font-label text-label-md text-on-surface-variant">{t('level')}</dt><dd className="mt-1 text-body-md">{detail.niveau}</dd></div>}
        {detail.duree && <div><dt className="font-label text-label-md text-on-surface-variant">{t('duration')}</dt><dd className="mt-1 text-body-md">{detail.duree}</dd></div>}
        {detail.statut && <div><dt className="font-label text-label-md text-on-surface-variant">{t('publicationStatus')}</dt><dd className="mt-1 text-body-md">{detail.statut}</dd></div>}
        {detail.description && <div className="sm:col-span-2 lg:col-span-3"><dt className="font-label text-label-md text-on-surface-variant">{t('description')}</dt><dd className="mt-1 whitespace-pre-wrap text-body-md"><AcademicText text={detail.description}/></dd></div>}
      </dl>

      {!detailsUnavailable && <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <section className="rounded-lg border border-outline-variant bg-surface-container-low p-4">
          <h3 className="font-title text-title-md">{t('tuitionFees')}</h3>
          {tariffs.length ? <div className="mt-3 grid gap-3">{tariffs.map((tariff) => <TariffCard key={tariff.id} tariff={tariff}/>)}</div> : !loading && !error && <p className="mt-3 text-body-sm text-on-surface-variant">Tarifs : à vérifier auprès de l’administration.</p>}
        </section>
        <section className="rounded-lg border border-outline-variant bg-surface-container-low p-4">
          <h3 className="font-title text-title-md">{t('admissionInformation')}</h3>
          <h4 className="mt-3 font-label text-label-md">{t('prerequisites')}</h4>
          {prerequisites.length ? <ul className="mt-2 list-disc space-y-1 ps-5 text-body-sm">{prerequisites.map((item) => <li key={item.id}><AcademicText text={item.description}/>{item.niveau && ` · ${item.niveau}`}</li>)}</ul> : !loading && !error && <p className="mt-1 text-body-sm text-on-surface-variant">{t('noPublishedPrerequisites')}</p>}
          <h4 className="mt-4 font-label text-label-md">{t('admissionConditions')}</h4>
          {admissionConditions.length ? <ul className="mt-2 list-disc space-y-1 ps-5 text-body-sm">{admissionConditions.map((item) => <li key={item.id}><AcademicText text={item.description}/></li>)}</ul> : !loading && !error && <p className="mt-1 text-body-sm text-on-surface-variant">{t('noPublishedAdmissionConditions')}</p>}
        </section>
        <section className="rounded-lg border border-outline-variant bg-surface-container-low p-4 lg:col-span-2">
          <h3 className="font-title text-title-md">{t('studyPlanAndSubjects')}</h3><p className="mt-2 text-body-sm text-on-surface-variant">Les options sont des alternatives. Ne pas additionner tous leurs crédits ; validité du plan à vérifier.</p>
          {specialties.length ? <div className="mt-3 space-y-4">{[...specialties].sort((a,b) => Number(b.nom === 'Tronc commun') - Number(a.nom === 'Tronc commun') || (a.nom ?? '').localeCompare(b.nom ?? '')).map((specialty) => <section key={specialty.id} className="rounded-md bg-surface p-3"><h4 className="font-label text-label-lg">{specialty.nom}</h4>{specialty.description && <p className="mt-1 text-body-sm text-on-surface-variant">{specialty.description}</p>}
            {plans.filter((plan) => plan.programme.specialite?.id === specialty.id).sort((a,b) => (a.programme.annee ?? 99)-(b.programme.annee ?? 99)).map(({ programme, subjects }) => <details key={programme.id} className="mt-3 rounded-lg border border-outline-variant p-3"><summary className="cursor-pointer font-label text-label-md text-primary">{programme.nom}{programme.annee ? ` · ${t('academicYear')} ${programme.annee}` : ''}</summary>{programme.description && <p className="mt-1 text-body-sm text-on-surface-variant"><AcademicText text={programme.description}/></p>}
              {subjects.length ? groupedSubjects(subjects).map(([semester, semesterSubjects]) => <div key={semester ?? 'none'} className="mt-3"><p className="font-label text-label-sm text-on-surface-variant">{semester === null ? t('semesterUnspecified') : `${t('semester')} ${semester}`}</p><ul className="mt-1 divide-y divide-outline-variant">{semesterSubjects.map((subject) => <li key={`${subject.programmeId}-${subject.matiereId}`} className="flex flex-wrap items-baseline justify-between gap-2 py-2 text-body-sm"><div className="min-w-0 flex-1"><span className="font-medium">{subject.matiere.nom}</span><span className="ms-2 text-xs text-on-surface-variant">{subject.matiere.code}</span>{subject.matiere.description?.startsWith('Type :') && <span className="block mt-1 text-xs text-primary">{subject.matiere.description.split('. ')[0]}{subject.matiere.description.includes('Groupe :') ? ` · ${subject.matiere.description.match(/Groupe : ([^.]+)/)?.[1] ?? ''}` : ''}</span>}<details className="mt-1 text-xs text-on-surface-variant"><summary className="cursor-pointer">Source / détail</summary><AcademicText text={subject.matiere.description}/></details></div><span className="text-on-surface-variant">{subject.matiere.credits != null ? `${subject.matiere.credits} ${t('credits')}` : 'Crédits : à vérifier'}{subject.coefficient != null ? ` · ${t('coefficient')} ${subject.coefficient}` : ' · Coeff. à vérifier'}</span></li>)}</ul></div>) : !error && <p className="mt-2 text-body-sm text-on-surface-variant">Matières : à vérifier auprès de la direction des études.</p>}
            </details>)}
            {plans.every((plan) => plan.programme.specialite?.id !== specialty.id) && !loading && !error && <p className="mt-2 text-body-sm text-on-surface-variant">Programme détaillé : à vérifier.</p>}
          </section>)}</div> : !loading && !error && <p className="mt-3 text-body-sm text-on-surface-variant">Plan d’études détaillé : à vérifier.</p>}
        </section>
      </div>}
    </section>
    </dialog>
  )
}
