/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { ApiError } from '../api/client'
import { catalogueApi, type CatalogueEntry } from '../api/catalogue'
import { portalApi, type CurrentUserResponse } from '../api/portal'
import { NotImplementedPanel } from '../components/NotImplementedPanel'
import { FeatureScaffold } from '../components/FeatureScaffold'
import { PortalLayout, type PortalNavItem } from '../components/PortalLayout'
import { CampusBanner, Metric, QuickLink, ProfileCard, formationIcon } from '../components/AcademicBrand'
import { Icon } from '../components/Icon'
import { DocumentsWorkspace } from '../components/DocumentsWorkspace'
import { DonutChart } from '../components/Charts'
import { FormationDetailsPanel } from '../components/FormationDetailsPanel'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'

export default function ResponsableDashboard() {
  const { t } = useApp()
  const { user } = useAuth()
  const location = useLocation()
  const section = location.pathname.replace(/^\/responsable\/?/, '') || 'dashboard'
  const [retryCount, setRetryCount] = useState(0)
  const [profile, setProfile] = useState<CurrentUserResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [programmes, setProgrammes] = useState<CatalogueEntry[]>([])
  const [programmesLoading, setProgrammesLoading] = useState(false)
  const [programmesError, setProgrammesError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [levelFilter, setLevelFilter] = useState('')
  const [durationFilter, setDurationFilter] = useState('')
  const [programmeYear, setProgrammeYear] = useState('')
  const [programmeFormation, setProgrammeFormation] = useState('')
  const [selectedFormation, setSelectedFormation] = useState<CatalogueEntry | null>(null)
  useEffect(() => { setSelectedFormation(null) }, [section])

  const nav: PortalNavItem[] = [
    { to: '/responsable', label: t('navDashboard'), icon: 'space_dashboard', group: t('navGroupOverview') },
    { to: '/responsable/formations', label: t('navPrograms'), icon: 'school', group: t('navGroupInstitution') },
    { to: '/responsable/programmes', label: t('navProgrammes'), icon: 'menu_book', group: t('navGroupInstitution') },
    { to: '/responsable/documents', label: t('navDocuments'), icon: 'description', group: t('navGroupServices') },
    { to: '/responsable/preinscriptions', label: t('navPreRegistration'), icon: 'person_add', group: t('navGroupServices') },
    { to: '/responsable/resultats-tests', label: t('navTestResults'), icon: 'assignment_turned_in', group: t('navGroupServices') },
    { to: '/responsable/entretiens', label: t('navHumanInterviews'), icon: 'forum', group: t('navGroupServices') },
    { to: '/responsable/equivalences', label: t('navEquivalences'), icon: 'swap_horiz', group: t('navGroupServices') },
    { to: '/responsable/profil', label: t('navProfile'), icon: 'person', group: t('navGroupAccount') },
  ]

  useEffect(() => {
    let active = true
    if (user?.role !== 'RESPONSABLE') { setLoading(false); return () => { active = false } }
    setLoading(true)
    setError(null)
    void portalApi.currentUser().then((result) => {
      if (!active) return
      if (result.user.role !== 'RESPONSABLE') setError(t('roleMismatch'))
      else if (!result.responsable) setError(t('responsableProfileMissing'))
      else setProfile(result)
    }).catch((reason: unknown) => {
      if (!active) return
      setError(reason instanceof ApiError ? reason.status === 0 ? t('errNetwork') : reason.status === 401 ? t('errSession') : reason.status === 403 ? t('accessDenied') : reason.status === 404 ? t('responsableProfileMissing') : reason.message : t('profileLoadError'))
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [retryCount, t, user?.role])

  const establishmentId = profile?.responsable?.etablissement.id
  useEffect(() => {
    if (section !== 'programmes' || establishmentId === undefined) return
    let active = true
    setProgrammesLoading(true)
    setProgrammesError(null)
    void catalogueApi.list('programmes', { etablissementId: establishmentId, limit: 100 }).then((result) => {
      if (active) setProgrammes(result.data)
    }).catch((reason: unknown) => {
      if (active) setProgrammesError(reason instanceof ApiError ? reason.status === 0 ? t('errNetwork') : reason.status === 401 ? t('errSession') : reason.status === 403 ? t('accessDenied') : reason.message : t('errGeneric'))
    }).finally(() => { if (active) setProgrammesLoading(false) })
    return () => { active = false }
  }, [section, establishmentId, retryCount, t])

  const formations = useMemo(() => profile?.responsable?.etablissement.formations ?? [], [profile])
  const formationLevels = useMemo(() => [...new Set(formations.map((item) => item.niveau?.trim()).filter((value): value is string => !!value))].sort((a, b) => a.localeCompare(b)), [formations])
  const formationDurations = useMemo(() => [...new Set(formations.map((item) => item.duree?.trim()).filter((value): value is string => !!value))].sort((a, b) => a.localeCompare(b)), [formations])
  const filteredFormations = useMemo(() => {
    const q = search.trim().toLocaleLowerCase()
    return formations.filter((item) => {
      const matchesSearch = !q || `${item.nom} ${item.niveau ?? ''} ${item.duree ?? ''}`.toLocaleLowerCase().includes(q)
      const matchesLevel = !levelFilter || item.niveau === levelFilter
      const matchesDuration = !durationFilter || item.duree === durationFilter
      return matchesSearch && matchesLevel && matchesDuration
    })
  }, [formations, search, levelFilter, durationFilter])
  const filteredProgrammes = useMemo(() => {
    const q = search.trim().toLocaleLowerCase()
    return programmes.filter(item => (!q || `${item.nom ?? ''} ${item.specialite?.nom ?? ''} ${item.specialite?.formation?.nom ?? ''}`.toLocaleLowerCase().includes(q)) && (!programmeYear || String(item.annee) === programmeYear) && (!programmeFormation || String(item.specialite?.formation?.id) === programmeFormation))
  }, [programmes, search, programmeYear, programmeFormation])
  const formationsByLevel = useMemo(() => {
    const counts = new Map<string, number>()
    for (const formation of formations) {
      const level = formation.niveau?.trim() || t('levelUnspecified')
      counts.set(level, (counts.get(level) ?? 0) + 1)
    }
    return [...counts].map(([label, value]) => ({ label, value }))
  }, [formations, t])

  if (!user) return <Navigate to="/auth?tab=login" replace />
  if (user.role !== 'RESPONSABLE') return <Navigate to={user.role === 'CANDIDAT' ? '/chat' : '/admin'} replace />
  if (['parametres', 'etablissement'].includes(section)) return <Navigate to="/responsable" replace />
  if (['gestion-documentaire', 'synchronisation'].includes(section)) return <Navigate to="/responsable/documents" replace />
  if (section === 'questions-entretien') return <Navigate to="/responsable/resultats-tests" replace />

  const institution = profile?.responsable?.etablissement
  const responsableProfile = profile?.responsable
  const openFormation = (formation: { id: number; nom: string; niveau: string | null; duree: string | null }) => {
    setSelectedFormation({
      ...formation,
      etablissement: institution ? { id: institution.id, code: institution.code, nom: institution.nom } : undefined,
    })
  }
  const titleKey = section === 'dashboard' ? 'navDashboard' : section === 'formations' ? 'navPrograms' : section === 'programmes' ? 'navProgrammes' : section === 'documents' ? 'navDocuments' : section === 'preinscriptions' ? 'navPreRegistration' : section === 'resultats-tests' ? 'navTestResults' : section === 'entretiens' ? 'navHumanInterviews' : section === 'equivalences' ? 'navEquivalences' : section === 'profil' ? 'navProfile' : 'navDashboard'
  let content

  if (loading) content = <p role="status" className="rounded-lg border border-outline-variant bg-surface p-4 text-body-md text-on-surface-variant">{t('checkingPermissions')}</p>
  else if (error) content = <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger bg-danger-container p-4 text-body-md text-on-danger-container"><span>{error}</span><button type="button" onClick={() => setRetryCount((count) => count + 1)} className="rounded-md border border-danger px-3 py-1.5 font-label text-label-md">{t('retry')}</button></div>
  else if (section === 'dashboard' && profile?.responsable && institution) content = (
    <div className="grid gap-5 xl:grid-cols-3">
      {selectedFormation && <FormationDetailsPanel key={selectedFormation.id} formation={selectedFormation} onClose={() => setSelectedFormation(null)} />}
      <div className="xl:col-span-3 sc-metrics"><Metric label={t('navPrograms')} value={formations.length} icon="school" /><Metric label="Cycles" value={formationLevels.length} icon="layers" /><Metric label={t('linkedInstitution')} value={institution.code} icon="account_balance" /></div>
      <div className="xl:col-span-2"><DonutChart title={t('formationsByLevel')} description={t('formationsByLevelDescription')} data={formationsByLevel} emptyMessage={t('noFormationLevels')} unit={t('formationUnit')} /></div>
      <section className="sc-panel"><h2 className="sc-panel-heading"><Icon name="bolt" />{t('quickAccess')}</h2><div className="grid gap-3"><QuickLink to="/responsable/documents" icon="description">{t('navDocuments')}</QuickLink><QuickLink to="/responsable/formations" icon="school">{t('navPrograms')}</QuickLink><QuickLink to="/responsable/programmes" icon="menu_book">{t('navProgrammes')}</QuickLink></div></section>
      <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm sm:p-6 xl:col-span-3"><div className="flex items-center justify-between gap-3"><h2 className="font-title text-title-lg">{t('navPrograms')}</h2><Link to="/responsable/formations" className="text-body-sm font-medium text-primary">{t('viewAll')}</Link></div>{formations.length ? <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{formations.slice(0, 6).map((item) => <li key={item.id} className="sc-formation-card"><button type="button" onClick={() => openFormation(item)} className="w-full text-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><span className="sc-formation-icon"><Icon name={formationIcon(item.nom)} size={28}/></span><span className="block font-label text-label-lg">{item.nom}</span><span className="mt-1 block text-body-sm text-on-surface-variant">{[item.niveau, item.duree].filter(Boolean).join(' · ')}</span><span className="mt-2 inline-block text-body-sm font-medium text-primary">{t('viewFormationDetails')} →</span></button></li>)}</ul> : <p className="mt-3 text-body-sm text-on-surface-variant">{t('noFormations')}</p>}</section>
    </div>
  )
  else if (section === 'formations' && institution) content = (
    <div className="space-y-5">
      {selectedFormation && <FormationDetailsPanel key={selectedFormation.id} formation={selectedFormation} onClose={() => setSelectedFormation(null)} />}
      <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-body-sm text-on-surface-variant">{institution.code} · {institution.nom}</p><h2 className="mt-1 font-title text-title-lg">{t('navPrograms')}</h2></div><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-secondary-container px-3 py-1 font-label text-label-md text-on-secondary-container">{t('formationCount', { count: formations.length })}</span></div></div><p className="mt-3 text-body-sm text-on-surface-variant">{t('formationScopeFromProfile')}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-body-sm"><span>{t('searchPrograms')}</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('searchPrograms')} className="rounded-md border border-outline bg-surface px-3 py-2 text-body-md focus:border-primary focus:ring-primary" /></label>
          <label className="flex flex-col gap-1.5 text-body-sm"><span>{t('filterLevel')}</span><select value={levelFilter} onChange={(event) => setLevelFilter(event.target.value)} className="rounded-md border border-outline bg-surface px-3 py-2 text-body-md focus:border-primary focus:ring-primary"><option value="">{t('allLevels')}</option>{formationLevels.map((level) => <option key={level} value={level}>{level}</option>)}</select></label>
          <label className="flex flex-col gap-1.5 text-body-sm"><span>{t('filterDuration')}</span><select value={durationFilter} onChange={(event) => setDurationFilter(event.target.value)} className="rounded-md border border-outline bg-surface px-3 py-2 text-body-md focus:border-primary focus:ring-primary"><option value="">{t('allDurations')}</option>{formationDurations.map((duration) => <option key={duration} value={duration}>{duration}</option>)}</select></label>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p aria-live="polite" className="text-body-sm text-on-surface-variant">{t('matchingFormations', { count: filteredFormations.length })}</p><button type="button" disabled={!search && !levelFilter && !durationFilter} onClick={() => { setSearch(''); setLevelFilter(''); setDurationFilter('') }} className="rounded-md border border-outline px-3 py-2 text-body-sm disabled:cursor-not-allowed disabled:opacity-50">{t('resetFilters')}</button></div>
        {filteredFormations.length ? <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{filteredFormations.map((item) => <li key={item.id} className="sc-formation-card"><button type="button" onClick={() => openFormation(item)} className="w-full text-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><span className="sc-formation-icon"><Icon name={formationIcon(item.nom)} size={28}/></span><span className="block font-title text-title-md">{item.nom}</span><span className="mt-2 block text-body-sm text-on-surface-variant">{[item.niveau, item.duree].filter(Boolean).join(' · ') || '—'}</span><span className="mt-3 inline-block text-body-sm font-medium text-primary">{t('viewFormationDetails')} →</span></button></li>)}</ul> : <p className="mt-4 text-body-sm text-on-surface-variant">{formations.length ? t('noResults') : t('noFormations')}</p>}
      </section>
    </div>
  )
  else if (section === 'programmes' && institution) content = (
    <section className="sc-panel"><h2 className="sc-panel-heading"><Icon name="menu_book" />{t('navProgrammes')}</h2><p className="text-body-sm text-on-surface-variant">{institution.nom}</p><div className="sc-filter-grid"><label>Rechercher<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Programme, spécialité…" /></label><label>Formation<select value={programmeFormation} onChange={e=>setProgrammeFormation(e.target.value)}><option value="">Toutes les formations</option>{formations.map(f=><option key={f.id} value={f.id}>{f.nom}</option>)}</select></label><label>Année<select value={programmeYear} onChange={e=>setProgrammeYear(e.target.value)}><option value="">Toutes les années</option>{[...new Set<number>(programmes.map(p=>p.annee).filter((y): y is number=>typeof y==='number'))].sort((a,b)=>a-b).map(y=><option key={y} value={y}>Année {y}</option>)}</select></label><button type="button" className="sc-outline-btn" onClick={()=>{setSearch('');setProgrammeYear('');setProgrammeFormation('')}}>{t('resetFilters')}</button></div>{programmesLoading ? <p role="status">{t('loading')}</p> : programmesError ? <div role="alert" className="text-danger">{programmesError} <button onClick={()=>setRetryCount(n=>n+1)} className="sc-outline-btn">{t('retry')}</button></div> : filteredProgrammes.length ? <div className="sc-table-wrap"><table className="sc-table"><thead><tr><th>Programme</th><th>Formation</th><th>Spécialité</th><th>Année</th></tr></thead><tbody>{filteredProgrammes.map(p=><tr key={p.id}><td><Icon name="description" className="text-primary me-2" />{p.nom}</td><td>{p.specialite?.formation?.nom ?? '—'}</td><td>{p.specialite?.nom ?? '—'}</td><td>{p.annee ?? '—'}</td></tr>)}</tbody></table></div>:<p>{t('noResults')}</p>}</section>
  )
  else if (section === 'profil' && responsableProfile) content = (
    <ProfileCard name={`${user.prenom} ${user.nom}`} email={user.email} role={t('responsable')} code={institution?.code} fields={[[t('firstName'),user.prenom],[t('lastName'),user.nom],[t('email'),profile?.user.email],[t('phone'),user.telephone || '—'],[t('accountRole'),t('responsable')],[t('linkedInstitution'),institution?.nom ?? '—'],[t('function'),responsableProfile.fonction ?? '—'],[t('service'),responsableProfile.service ?? '—']]} />
  )
  else if (section === 'documents' && institution && responsableProfile) content = <DocumentsWorkspace key={`${user.id}:${institution.id}`} institution={institution} />
  else if (section === 'preinscriptions') content = <NotImplementedPanel title={t('navPreRegistration')} description={t('managerPreRegistrationsPending')} />
  else if (section === 'resultats-tests') content = <NotImplementedPanel title={t('navTestResults')} description={t('managerTestResultsPending')} />
  else if (section === 'entretiens') content = <NotImplementedPanel title={t('navHumanInterviews')} description={t('managerInterviewsPending')} />
  else if (section === 'equivalences') content = <FeatureScaffold title={t('navEquivalences')} description={t('responsableEquivalenceNotReady')} sections={['equivalenceRequests', 'equivalenceReport', 'humanDecision']} />
  else content = <NotImplementedPanel title={t('notImplementedTitle')} />

  return <PortalLayout title={t(titleKey)} description={t('responsableDashboardIntro')} roleLabel={t('responsable')} navigation={nav}>{!loading && !error && institution && <CampusBanner title={section === 'dashboard' ? t('welcomeCandidate', {name:user.prenom}) : t(titleKey)} subtitle={institution.nom} codes={[institution.code]} icon={nav.find(n=>n.to===location.pathname)?.icon ?? 'school'} />}{content}</PortalLayout>
}
