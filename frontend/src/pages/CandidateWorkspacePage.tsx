/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { ApiError } from '../api/client'
import { catalogueApi, type CatalogueEntry } from '../api/catalogue'
import { portalApi } from '../api/portal'
import type { User } from '../api/types'
import { FormationDetailsPanel } from '../components/FormationDetailsPanel'
import { tariffAmount } from '../components/AcademicInfo'
import { NotImplementedPanel } from '../components/NotImplementedPanel'
import { PortalLayout, type PortalNavItem } from '../components/PortalLayout'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'

export default function CandidateWorkspacePage() {
  const { t } = useApp()
  const { user } = useAuth()
  const location = useLocation()
  const section = location.pathname.replace(/^\/candidat\/?/, '') || 'demarches'
  const [retryCount, setRetryCount] = useState(0)
  const [profileLoading, setProfileLoading] = useState(true)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [verified, setVerified] = useState(false)
  const [formations, setFormations] = useState<CatalogueEntry[]>([])
  const [fees, setFees] = useState<CatalogueEntry[]>([])
  const [conditions, setConditions] = useState<CatalogueEntry[]>([])
  const [catalogueLoading, setCatalogueLoading] = useState(false)
  const [catalogueError, setCatalogueError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [campus, setCampus] = useState('')
  const [level, setLevel] = useState('')
  const [selectedFormation, setSelectedFormation] = useState<CatalogueEntry | null>(null)
  useEffect(() => { setSelectedFormation(null) }, [section])


  const nav: PortalNavItem[] = [
    { to: '/chat', label: t('navChat'), icon: 'chat' },
    { to: '/candidat/demarches', label: t('navMyRequests'), icon: 'assignment' },
    { to: '/candidat/catalogue', label: t('catalogueTitle'), icon: 'school' },
    { to: '/candidat/profil', label: t('navProfile'), icon: 'person' },
  ]

  useEffect(() => {
    let active = true
    if (user?.role !== 'CANDIDAT') { setProfileLoading(false); return () => { active = false } }
    setProfileLoading(true)
    setProfileError(null)
    setVerified(false)
    void portalApi.currentUser()
      .then((result) => {
        if (!active) return
        if (result.user.role !== 'CANDIDAT') { setProfileError(t('roleMismatch')); return }
        setVerified(true)
      })
      .catch((error: unknown) => {
        if (!active) return
        setProfileError(error instanceof ApiError ? error.status === 0 ? t('errNetwork') : error.status === 401 ? t('errSession') : error.status === 403 ? t('errForbidden') : error.message : t('profileLoadError'))
      })
      .finally(() => { if (active) setProfileLoading(false) })
    return () => { active = false }
  }, [retryCount, t, user?.role])

  useEffect(() => {
    if (section !== 'catalogue' || user?.role !== 'CANDIDAT') return
    let active = true
    setCatalogueLoading(true)
    setCatalogueError(null)
    void Promise.allSettled([
      catalogueApi.list('formations', { limit: 100 }),
      catalogueApi.list('tarifs', { limit: 100 }),
      catalogueApi.list('conditions-admission', { limit: 100 }),
    ]).then(([formationResult, feeResult, conditionResult]) => {
      if (!active) return
      const failures: string[] = []
      const errorMessage = (error: unknown) => error instanceof ApiError ? error.status === 0 ? t('errNetwork') : error.status === 401 ? t('errSession') : error.status === 403 ? t('errForbidden') : error.message : t('errGeneric')
      if (formationResult.status === 'fulfilled') setFormations(formationResult.value.data)
      else { setFormations([]); failures.push(errorMessage(formationResult.reason)) }
      if (feeResult.status === 'fulfilled') setFees(feeResult.value.data)
      else { setFees([]); failures.push(errorMessage(feeResult.reason)) }
      if (conditionResult.status === 'fulfilled') setConditions(conditionResult.value.data)
      else { setConditions([]); failures.push(errorMessage(conditionResult.reason)) }
      setCatalogueError(failures.length ? failures.join(' · ') : null)
    }).finally(() => { if (active) setCatalogueLoading(false) })
    return () => { active = false }
  }, [section, retryCount, t, user?.role])

  const filteredFormations = useMemo(() => {
    const text = query.trim().toLocaleLowerCase()
    return formations.filter(formation => (!campus || formation.etablissement?.code === campus) && (!level || formation.niveau === level) && (!text || `${formation.nom ?? ''} ${formation.description ?? ''} ${formation.niveau ?? ''}`.toLocaleLowerCase().includes(text)))
  }, [formations, query, campus, level])

  if (!user) return <Navigate to="/auth?tab=login" replace />
  if (user.role !== 'CANDIDAT') return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/responsable'} replace />
  if (section === 'orientation') return <Navigate to="/candidat/catalogue" replace />
  if (['preinscription', 'equivalences', 'rendez-vous', 'entretien', 'dashboard'].includes(section)) return <Navigate to="/candidat/demarches" replace />

  const renderCatalogue = () => (
    <div className="flex flex-col gap-5">
      <div className="sc-hero rounded-2xl p-6 sm:p-8"><p className="text-label-md uppercase tracking-widest">IIT · ISA · ISB</p><h2 className="mt-2 font-display text-headline-lg">Trouvez votre parcours universitaire</h2><p className="mt-2 max-w-2xl text-body-md">Explorez les formations, les plans d’études et les frais publiés. Les informations non confirmées sont signalées.</p></div>
      <Link to="/chat" className="self-start rounded-md border border-outline bg-surface px-4 py-2 font-label text-label-md text-primary hover:bg-surface-container">{t('guidanceInChat')}</Link>
      <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="font-title text-title-lg">{t('catalogueTitle')}</h2><p className="mt-1 text-body-sm text-on-surface-variant">{t('catalogueDescription')}</p></div>
          <span className="rounded-full bg-secondary-container px-3 py-1 font-label text-label-md text-on-secondary-container">{t('formationCount', { count: formations.length })}</span>
        </div>
        <label className="mt-4 block"><span className="sr-only">{t('searchPrograms')}</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('searchPrograms')} className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-body-md focus:border-primary focus:ring-primary" /></label>
        <div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-body-sm">Établissement<select value={campus} onChange={e=>{setCampus(e.target.value);setSelectedFormation(null)}} className="mt-1 w-full rounded-md border-outline bg-surface"><option value="">Tous les établissements</option>{[...new Set(formations.map(f=>f.etablissement?.code).filter((x): x is string=>Boolean(x)))].sort().map(x=><option key={x}>{x}</option>)}</select></label><label className="text-body-sm">Niveau<select value={level} onChange={e=>{setLevel(e.target.value);setSelectedFormation(null)}} className="mt-1 w-full rounded-md border-outline bg-surface"><option value="">Tous les niveaux</option>{[...new Set(formations.map(f=>f.niveau).filter((x): x is string=>Boolean(x)))].sort().map(x=><option key={x}>{x}</option>)}</select></label></div>
        {selectedFormation && <FormationDetailsPanel key={selectedFormation.id} formation={selectedFormation} onClose={()=>setSelectedFormation(null)}/>}
        {catalogueError && <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-danger-container p-3 text-body-sm text-on-danger-container"><span>{catalogueError}</span><button type="button" onClick={() => setRetryCount((n) => n + 1)} className="rounded-md border border-danger px-3 py-1.5 font-label text-label-md">{t('retry')}</button></div>}
        {catalogueLoading ? <p role="status" className="mt-4 text-body-sm text-on-surface-variant">{t('loading')}</p> : filteredFormations.length === 0 ? <p className="mt-4 text-body-sm text-on-surface-variant">{formations.length ? t('noResults') : t('noFormations')}</p> : (
          <ul className="mt-4 grid gap-3 xl:grid-cols-2">{filteredFormations.map((formation) => {
            const feeItems = fees.filter((fee) => fee.formationId === formation.id)
            const conditionItems = conditions.filter((item) => (item.formationId ?? item.formation?.id) === formation.id)
            return <li key={formation.id} className="sc-catalogue-card flex flex-col rounded-xl border border-outline-variant bg-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="font-title text-title-md">{formation.nom}</h3>{formation.niveau && <span className="rounded-full bg-surface-container px-2.5 py-1 text-label-md text-on-surface-variant">{formation.niveau}</span>}</div>
              {formation.etablissement && <p className="mt-1 text-body-sm text-on-surface-variant">{formation.etablissement.code} · {formation.etablissement.nom}</p>}
              {formation.description && <p className="mt-3 line-clamp-3 text-body-sm">{formation.description}</p>}
              {formation.duree && <p className="mt-2 text-body-sm text-on-surface-variant">{t('duration')}: {formation.duree}</p>}
              {conditionItems.length > 0 && <div className="mt-3"><h4 className="font-label text-label-md">{t('admissionConditions')}</h4><ul className="mt-1 list-disc ps-5 text-body-sm text-on-surface-variant">{conditionItems.map((item) => <li key={item.id}>{item.description}</li>)}</ul></div>}
              {feeItems.length > 0 ? <div className="mt-3"><h4 className="font-label text-label-md">{t('programFees')}</h4><ul className="mt-1 space-y-1 text-body-sm text-on-surface-variant">{feeItems.map((fee) => <li key={fee.id}>{tariffAmount(fee)} — {fee.libelle?.includes('international') ? 'International' : fee.libelle?.includes('national') ? 'National' : fee.libelle}</li>)}</ul></div> : !catalogueError && <p className="mt-3 text-body-sm text-on-surface-variant">Tarif : À vérifier auprès de l’administration.</p>}
              <button type="button" onClick={()=>{setSelectedFormation(formation)}} className="mt-4 rounded-lg bg-primary px-4 py-2.5 text-label-md font-medium text-on-primary hover:opacity-90">Voir tarifs et plan d’études</button>
            </li>
          })}</ul>
        )}
      </section>
    </div>
  )

  let content
  if (profileLoading) content = <p role="status" className="rounded-lg border border-outline-variant bg-surface p-4 text-body-md text-on-surface-variant">{t('checkingPermissions')}</p>
  else if (profileError) content = <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger bg-danger-container p-4 text-body-md text-on-danger-container"><span>{profileError}</span><button type="button" onClick={() => setRetryCount((n) => n + 1)} className="rounded-md border border-danger px-3 py-1.5 font-label text-label-md">{t('retry')}</button></div>
  else if (!verified) content = null
  else if (section === 'demarches') content = (
    <div className="flex flex-col gap-5">
      <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm sm:p-6">
        <h2 className="font-title text-title-lg">{t('navMyRequests')}</h2>
        <p className="mt-2 text-body-md text-on-surface-variant">{t('requestsInChat')}</p>
        <Link to="/chat" className="mt-4 inline-flex rounded-md bg-primary px-4 py-2 font-label text-label-md text-on-primary hover:opacity-95">{t('navChat')}</Link>
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <NotImplementedPanel title={t('navPreRegistration')} description={t('preRegistrationTrackingPending')} />
        <NotImplementedPanel title={t('navEquivalences')} description={t('equivalenceTrackingPending')} />
        <NotImplementedPanel title={t('navAdmissionTest')} description={t('testTrackingPending')} />
        <NotImplementedPanel title={t('navAppointments')} description={t('appointmentTrackingPending')} />
      </div>
    </div>
  )
  else if (section === 'profil') content = (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm sm:p-6"><h2 className="font-title text-title-lg">{t('personalProfileTitle')}</h2><dl className="mt-4 grid gap-4 sm:grid-cols-2">{[[t('firstName'), user.prenom], [t('lastName'), user.nom], [t('email'), user.email], [t('phone'), (user as User & { telephone?: string | null }).telephone || '—']].map(([label, value]) => <div key={label}><dt className="font-label text-label-md text-on-surface-variant">{label}</dt><dd className="mt-1 break-all text-body-md">{value}</dd></div>)}</dl></section>
      <NotImplementedPanel title={t('profileAcademicTitle')} description={t('academicDataUnavailable')} />
    </div>
  )
  else if (section === 'catalogue') content = renderCatalogue()
  else content = <Navigate to="/candidat/demarches" replace />

  const titleKey = section === 'profil' ? 'navProfile' : section === 'catalogue' ? 'catalogueTitle' : 'navMyRequests'
  return <PortalLayout title={t(titleKey)} description={t('roleWorkspaceDescription')} roleLabel={t('candidate')} navigation={nav}>{content}</PortalLayout>
}
