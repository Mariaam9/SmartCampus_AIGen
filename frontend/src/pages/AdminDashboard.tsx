/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { ApiError } from '../api/client'
import { catalogueApi, type CatalogueEntry, type CataloguePage } from '../api/catalogue'
import { portalApi, type EstablishmentSummary, type ResponsableRegistration } from '../api/portal'
import type { User } from '../api/types'
import { AccountDirectory, type DirectoryAccount } from '../components/AccountDirectory'
import { NotImplementedPanel } from '../components/NotImplementedPanel'
import { Icon } from '../components/Icon'
import { EstablishmentAvatar } from '../components/EstablishmentAvatar'
import { DonutChart } from '../components/Charts'
import { CampusBanner, Metric, QuickLink, SchoolLogo, ProfileCard, formationIcon } from '../components/AcademicBrand'
import { FormationDetailsPanel } from '../components/FormationDetailsPanel'
import { PortalLayout, type PortalNavItem } from '../components/PortalLayout'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'

type Establishment = EstablishmentSummary & { formations?: Array<{ id: number; nom: string; niveau: string | null; duree: string | null }> }

const emptyForm: ResponsableRegistration = {
  email: '', password: '', nom: '', prenom: '', telephone: '', etablissementId: 0, fonction: '', service: '',
}

function apiMessage(error: unknown, t: (key: string) => string): string {
  if (!(error instanceof ApiError)) return t('errGeneric')
  if (error.status === 0) return t('errNetwork')
  if (error.status === 401) return t('errSession')
  if (error.status === 403) return t('adminAccessDenied')
  return error.message || t('errGeneric')
}

export default function AdminDashboard() {
  const { t } = useApp()
  const { user } = useAuth()
  const location = useLocation()
  const section = location.pathname.replace(/^\/admin\/?/, '') || 'dashboard'
  const [retryCount, setRetryCount] = useState(0)
  const [adminVerified, setAdminVerified] = useState(false)
  const [checking, setChecking] = useState(true)
  const [pageError, setPageError] = useState<string | null>(null)
  const [establishments, setEstablishments] = useState<Establishment[]>([])
  const [establishmentsLoading, setEstablishmentsLoading] = useState(false)
  const [establishmentsError, setEstablishmentsError] = useState<string | null>(null)
  const [catalogueFormations, setCatalogueFormations] = useState<CatalogueEntry[]>([])
  const [cataloguePagination, setCataloguePagination] = useState<CataloguePage<CatalogueEntry>['pagination'] | null>(null)
  const [catalogueLoading, setCatalogueLoading] = useState(false)
  const [catalogueError, setCatalogueError] = useState<string | null>(null)
  const [formationSearch, setFormationSearch] = useState('')
  const [formationLevelFilter, setFormationLevelFilter] = useState('')
  const [formationEstablishmentFilter, setFormationEstablishmentFilter] = useState('')
  const [formationPage, setFormationPage] = useState(1)
  const [selectedFormation, setSelectedFormation] = useState<CatalogueEntry | null>(null)
  useEffect(() => { setSelectedFormation(null) }, [section])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [showResponsableForm, setShowResponsableForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [createdAccounts, setCreatedAccounts] = useState<DirectoryAccount[]>([])
  useEffect(() => { setCreatedAccounts([]) }, [user?.id])

  const nav: PortalNavItem[] = [
    { to: '/admin', label: t('navDashboard'), icon: 'space_dashboard', group: t('navGroupOverview') },
    { to: '/admin/etablissements', label: t('navInstitutions'), icon: 'account_balance', group: t('navGroupCampus') },
    { to: '/admin/formations', label: t('navAllFormations'), icon: 'school', group: t('navGroupCampus') },
    { to: '/admin/responsables', label: t('navManagers'), icon: 'badge', group: t('navGroupAdministration') },
    { to: '/admin/utilisateurs', label: t('navUsers'), icon: 'group', group: t('navGroupAdministration') },
    { to: '/admin/profil', label: t('navProfile'), icon: 'person', group: t('navGroupAccount') },
  ]
  const needsEstablishments = ['dashboard', 'etablissements', 'formations', 'responsables'].includes(section)

  useEffect(() => {
    let active = true
    if (user?.role !== 'ADMIN') { setChecking(false); return () => { active = false } }
    setChecking(true)
    setPageError(null)
    setEstablishmentsError(null)
    setEstablishmentsLoading(needsEstablishments)
    void portalApi.adminCheck().then(async () => {
      if (!active) return
      setAdminVerified(true)
      if (!needsEstablishments) return
      try {
        const result = await portalApi.establishments()
        if (active) setEstablishments(result)
      } catch (error) {
        if (active) setEstablishmentsError(apiMessage(error, t))
      } finally {
        if (active) setEstablishmentsLoading(false)
      }
    }).catch((error: unknown) => {
      if (active) { setAdminVerified(false); setPageError(apiMessage(error, t)) }
    }).finally(() => { if (active) setChecking(false) })
    return () => { active = false }
  }, [retryCount, t, user?.role, needsEstablishments])

  useEffect(() => {
    let active = true
    if (!adminVerified || section !== 'formations') return () => { active = false }
    setCatalogueLoading(true)
    setCatalogueError(null)
    void catalogueApi.list('formations', {
      page: formationPage,
      limit: 12,
      search: formationSearch.trim() || undefined,
      etablissementId: formationEstablishmentFilter ? Number(formationEstablishmentFilter) : undefined,
      niveau: formationLevelFilter.trim() || undefined,
    }).then((result) => {
      if (active) {
        setCatalogueFormations(result.data)
        setCataloguePagination(result.pagination)
      }
    }).catch((error: unknown) => {
      if (active) setCatalogueError(apiMessage(error, t))
    }).finally(() => { if (active) setCatalogueLoading(false) })
    return () => { active = false }
  }, [adminVerified, section, formationPage, formationSearch, formationLevelFilter, formationEstablishmentFilter, retryCount, t])

  const filteredEstablishments = useMemo(() => {
    const q = search.trim().toLocaleLowerCase()
    return q ? establishments.filter((item) => `${item.nom} ${item.code}`.toLocaleLowerCase().includes(q)) : establishments
  }, [establishments, search])
  const formationCount = establishments.reduce((sum, item) => sum + (item.formations?.length ?? 0), 0)
  const formationsByEstablishment = useMemo(() => establishments.map((item) => ({
    label: item.code ? `${item.code} · ${item.nom}` : item.nom,
    value: item.formations?.length ?? 0,
  })), [establishments])

  if (!user) return <Navigate to="/auth?tab=login" replace />
  if (user.role !== 'ADMIN') return <Navigate to={user.role === 'CANDIDAT' ? '/chat' : '/responsable'} replace />
  if (section === 'parametres') return <Navigate to="/admin" replace />

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    setSuccess(null)
    setSubmitting(true)
    try {
      const payload = {
        ...form,
        email: form.email.trim(), nom: form.nom.trim(), prenom: form.prenom.trim(),
        telephone: form.telephone?.trim() || undefined,
        fonction: form.fonction?.trim() || undefined,
        service: form.service?.trim() || undefined,
      }
      const result = await portalApi.createResponsable(payload)
      const account: User = result.user
      const school = establishments.find(item => item.id === payload.etablissementId)
      setCreatedAccounts(previous => [...previous.filter(item => item.id !== account.id), { ...account, institution: school?.code, source: 'Créé durant cette session' }])
      setSuccess(t('responsableCreated', { name: `${result.user.prenom} ${result.user.nom}`.trim(), email: result.user.email }))
      setForm({ ...emptyForm, etablissementId: form.etablissementId })
      setShowResponsableForm(false)
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) setFormError(t('errEmailTaken'))
      else if (error instanceof ApiError && error.status === 400) setFormError(error.message || t('errInvalid'))
      else if (error instanceof ApiError && error.status === 404) setFormError(t('establishmentUnavailable'))
      else setFormError(apiMessage(error, t))
    } finally {
      setSubmitting(false)
    }
  }

  const roleLabel = t('administrator')
  const titleKey = section === 'dashboard' ? 'navDashboard' : section === 'etablissements' ? 'navInstitutions' : section === 'formations' ? 'navAllFormations' : section === 'responsables' ? 'navManagers' : section === 'utilisateurs' ? 'navUsers' : section === 'profil' ? 'navProfile' : 'navDashboard'
  let content

  if (checking) content = <p role="status" className="rounded-lg border border-outline-variant bg-surface p-4 text-body-md text-on-surface-variant">{t('checkingPermissions')}</p>
  else if (pageError) content = <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger bg-danger-container p-4 text-body-md text-on-danger-container"><span>{pageError}</span><button type="button" onClick={() => setRetryCount((count) => count + 1)} className="rounded-md border border-danger px-3 py-1.5 font-label text-label-md">{t('retry')}</button></div>
  else if (!adminVerified) content = null
  else if (section === 'dashboard') content = (
    <div className="space-y-5">
      {establishmentsError ? <p role="alert" className="sc-panel text-danger">{establishmentsError}</p> : establishmentsLoading ? <p role="status">{t('loading')}</p> : <>
        <div className="sc-metrics"><Metric label={t('navInstitutions')} value={establishments.length} icon="account_balance" /><Metric label={t('navAllFormations')} value={formationCount} icon="school" /><Metric label={t('navManagers')} value={<span className="sc-metric-unavailable">Non disponible</span>} icon="badge" /><Metric label={t('navUsers')} value={<span className="sc-metric-unavailable">Non disponible</span>} icon="group" /></div>
        <div className="grid gap-5 xl:grid-cols-2"><DonutChart title={t('formationsByEstablishment')} description={t('formationsByEstablishmentDescription')} data={formationsByEstablishment} emptyMessage={t('chartNoEstablishments')} unit={t('formationUnit')} /><section className="sc-panel"><h2 className="sc-panel-heading"><Icon name="bolt" />{t('quickAccess')}</h2><div className="sc-quick-grid"><QuickLink to="/admin/etablissements" icon="account_balance">{t('navInstitutions')}</QuickLink><QuickLink to="/admin/formations" icon="school">{t('navAllFormations')}</QuickLink><QuickLink to="/admin/responsables" icon="person_add">{t('createResponsable')}</QuickLink></div></section></div>
        <section className="sc-panel"><h2 className="sc-panel-heading"><Icon name="account_balance" />{t('establishments')}</h2><div className="grid gap-3 md:grid-cols-3">{establishments.map(item => <Link className="sc-institution-mini" key={item.id} to="/admin/etablissements"><SchoolLogo code={item.code} /><strong>{item.code}</strong><span>{item.nom}</span><span className="sc-pill">{t('formationCount', {count:item.formations?.length ?? 0})}</span></Link>)}</div></section>
        <section className="sc-panel"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="sc-panel-heading"><Icon name="school" />{t('navAllFormations')}</h2><Link to="/admin/formations" className="text-primary">{t('viewAll')} →</Link></div><div className="sc-table-wrap"><table className="sc-table"><thead><tr><th>Formation</th><th>{t('establishment')}</th><th>{t('filterLevel')}</th><th>{t('duration')}</th></tr></thead><tbody>{establishments.flatMap(e => (e.formations ?? []).map(f=>({...f, code:e.code}))).slice(0,6).map(f=><tr key={f.id}><td>{f.nom}</td><td>{f.code}</td><td>{f.niveau ?? '—'}</td><td>{f.duree ?? '—'}</td></tr>)}</tbody></table></div></section>
      </>}
    </div>
  )
  else if (section === 'etablissements') content = (
    <div className="flex flex-col gap-5"><section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-title text-title-lg">{t('establishments')}</h2><p className="mt-1 text-body-sm text-on-surface-variant">{t('realEstablishmentData')}</p></div><span className="rounded-full bg-secondary-container px-3 py-1 font-label text-label-md text-on-secondary-container">{t('availableEstablishments', { count: establishments.length })}</span></div><label className="mt-4 block"><span className="sr-only">{t('search')}</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('search')} className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-body-md focus:border-primary focus:ring-primary" /></label>{establishmentsLoading ? <p role="status" className="mt-4 text-body-sm text-on-surface-variant">{t('loading')}</p> : establishmentsError ? <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-danger-container p-3 text-body-sm text-on-danger-container"><span>{establishmentsError}</span><button type="button" onClick={() => setRetryCount((count) => count + 1)} className="rounded-md border border-danger px-3 py-1.5 font-label text-label-md">{t('retry')}</button></div> : filteredEstablishments.length ? <ul className="mt-4 grid gap-4 xl:grid-cols-3">{filteredEstablishments.map((item) => <li key={item.id} className="sc-institution-card"><div className="flex flex-wrap items-start justify-between gap-2"><EstablishmentAvatar name={item.nom} code={item.code} /><span className="rounded-full bg-surface-container px-2.5 py-1 text-label-md text-on-surface-variant">{t('formationCount', { count: item.formations?.length ?? 0 })}</span></div>{item.formations?.length ? <details className="mt-3"><summary className="sc-details-trigger">{t('viewFormationDetails')}</summary><ul className="mt-3 divide-y divide-outline-variant">{item.formations.map((formation) => <li key={formation.id} className="py-2 text-body-sm"><span className="font-medium">{formation.nom}</span><span className="ms-2 text-on-surface-variant">{[formation.niveau, formation.duree].filter(Boolean).join(' · ')}</span></li>)}</ul></details> : <p className="mt-3 text-body-sm text-on-surface-variant">{t('noFormations')}</p>}</li>)}</ul> : <p className="mt-4 text-body-sm text-on-surface-variant">{establishments.length ? t('noResults') : t('noEstablishments')}</p>}</section></div>
  )
  else if (section === 'formations') content = (
    <div className="flex flex-col gap-5">
      {selectedFormation && <FormationDetailsPanel key={selectedFormation.id} formation={selectedFormation} onClose={() => setSelectedFormation(null)} />}
      <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-title text-title-lg">{t('publishedCatalogue')}</h2><p className="mt-1 text-body-sm text-on-surface-variant">{t('catalogueDescription')}</p></div></div>

        {establishmentsError && <p role="alert" className="mt-4 rounded-md bg-danger-container p-3 text-body-sm text-on-danger-container">{t('establishmentFilterUnavailable')} {establishmentsError}</p>}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-body-sm"><span>{t('searchPrograms')}</span><input type="search" value={formationSearch} onChange={(event) => { setFormationSearch(event.target.value); setFormationPage(1) }} placeholder={t('searchPrograms')} className="rounded-md border border-outline bg-surface px-3 py-2 text-body-md focus:border-primary focus:ring-primary" /></label>
          <label className="flex flex-col gap-1.5 text-body-sm"><span>{t('filterEstablishment')}</span><select value={formationEstablishmentFilter} onChange={(event) => { setFormationEstablishmentFilter(event.target.value); setFormationPage(1) }} disabled={establishmentsLoading || !!establishmentsError} className="rounded-md border border-outline bg-surface px-3 py-2 text-body-md focus:border-primary focus:ring-primary disabled:opacity-60"><option value="">{t('allEstablishments')}</option>{establishments.map((item) => <option key={item.id} value={item.id}>{item.code} · {item.nom}</option>)}</select></label>
          <label className="flex flex-col gap-1.5 text-body-sm"><span>{t('filterLevel')}</span><input type="search" value={formationLevelFilter} onChange={(event) => { setFormationLevelFilter(event.target.value); setFormationPage(1) }} placeholder={t('enterLevel')} className="rounded-md border border-outline bg-surface px-3 py-2 text-body-md focus:border-primary focus:ring-primary" /></label>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p aria-live="polite" className="text-body-sm text-on-surface-variant">{cataloguePagination && !catalogueLoading && !catalogueError ? t('matchingFormations', { count: cataloguePagination.total }) : ''}</p><button type="button" disabled={!formationSearch && !formationLevelFilter && !formationEstablishmentFilter} onClick={() => { setFormationSearch(''); setFormationLevelFilter(''); setFormationEstablishmentFilter(''); setFormationPage(1) }} className="rounded-md border border-outline px-3 py-2 text-body-sm disabled:cursor-not-allowed disabled:opacity-50">{t('resetFilters')}</button></div>
        {catalogueLoading ? <p role="status" className="mt-4 text-body-sm text-on-surface-variant">{t('loading')}</p> : catalogueError ? <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-danger-container p-3 text-body-sm text-on-danger-container"><span>{catalogueError}</span><button type="button" onClick={() => setRetryCount((count) => count + 1)} className="rounded-md border border-danger px-3 py-1.5 font-label text-label-md">{t('retry')}</button></div> : catalogueFormations.length ? <>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{catalogueFormations.map((formation) => <li key={formation.id} className="sc-formation-card"><button type="button" onClick={() => setSelectedFormation(formation)} className="w-full text-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><span className="sc-formation-icon"><Icon name={formationIcon(formation.nom)} size={28} /></span><span className="flex flex-wrap items-start justify-between gap-2"><span className="font-title text-title-md">{formation.nom}</span>{formation.niveau && <span className="rounded-full bg-surface-container px-2.5 py-1 text-label-md text-on-surface-variant">{formation.niveau}</span>}</span>{formation.etablissement && <span className="mt-1 block text-body-sm text-on-surface-variant">{formation.etablissement.code} · {formation.etablissement.nom}</span>}{formation.description && <span className="sc-description mt-3 block text-body-sm">{formation.description}</span>}{formation.duree && <span className="mt-2 block text-body-sm text-on-surface-variant">{t('duration')}: {formation.duree}</span>}<span className="mt-3 inline-block text-body-sm font-medium text-primary">{t('viewFormationDetails')} →</span></button></li>)}</ul>
          {cataloguePagination && cataloguePagination.totalPages > 1 && <nav aria-label={t('pagination')} className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant pt-4"><span className="text-body-sm text-on-surface-variant">{t('pageOf', { page: cataloguePagination.page, total: cataloguePagination.totalPages })}</span><div className="flex gap-2"><button type="button" disabled={cataloguePagination.page <= 1 || catalogueLoading} onClick={() => setFormationPage((page) => Math.max(1, page - 1))} className="rounded-md border border-outline px-3 py-2 font-label text-label-md disabled:opacity-50">{t('previous')}</button><button type="button" disabled={cataloguePagination.page >= cataloguePagination.totalPages || catalogueLoading} onClick={() => setFormationPage((page) => Math.min(cataloguePagination.totalPages, page + 1))} className="rounded-md border border-outline px-3 py-2 font-label text-label-md disabled:opacity-50">{t('next')}</button></div></nav>}
        </> : <p className="mt-4 text-body-sm text-on-surface-variant">{formationSearch || formationLevelFilter || formationEstablishmentFilter ? t('noResults') : t('noFormations')}</p>}
      </section>

    </div>
  )
  else if (section === 'responsables') content = (
    <div className="flex flex-col gap-5">
      {success && <p role="status" className="rounded-lg border border-success bg-success-container p-4 text-body-sm text-on-success-container">{success}</p>}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-outline-variant bg-surface p-5 shadow-sm sm:p-6">
        <div><h2 className="sc-panel-heading"><Icon name="person_add" />{t('createResponsable')}</h2><p className="mt-1 text-body-sm text-on-surface-variant">{t('responsableCreationDescription')}</p></div>
        <button type="button" onClick={() => { setFormError(null); setSuccess(null); setShowResponsableForm((open) => !open) }} className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 font-label text-label-md text-on-primary hover:opacity-95"><Icon name={showResponsableForm ? 'close' : 'add'} size={18} />{showResponsableForm ? t('cancel') : t('addManager')}</button>
      </section>
      {showResponsableForm && <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm sm:p-6">
        <h3 className="font-title text-title-lg">{t('createResponsable')}</h3><p className="mt-1 text-body-sm text-on-surface-variant">{t('responsableCreationDescription')}</p>
        {formError && <p role="alert" className="mt-4 rounded-md bg-danger-container p-3 text-body-sm text-on-danger-container">{formError}</p>}
        <form onSubmit={(event) => { void submit(event) }} className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-body-sm"><span>{t('firstName')}</span><input required maxLength={100} autoComplete="given-name" value={form.prenom} onChange={(event) => setForm((current) => ({ ...current, prenom: event.target.value }))} className="rounded-md border border-outline bg-surface px-3 py-2 text-body-md focus:border-primary focus:ring-primary" /></label>
          <label className="flex flex-col gap-1.5 text-body-sm"><span>{t('lastName')}</span><input required maxLength={100} autoComplete="family-name" value={form.nom} onChange={(event) => setForm((current) => ({ ...current, nom: event.target.value }))} className="rounded-md border border-outline bg-surface px-3 py-2 text-body-md focus:border-primary focus:ring-primary" /></label>
          <label className="flex flex-col gap-1.5 text-body-sm sm:col-span-2"><span>{t('email')}</span><input required type="email" autoComplete="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} className="rounded-md border border-outline bg-surface px-3 py-2 text-body-md focus:border-primary focus:ring-primary" /></label>
          <label className="flex flex-col gap-1.5 text-body-sm"><span>{t('phone')}</span><input type="tel" maxLength={30} autoComplete="tel" value={form.telephone} onChange={(event) => setForm((current) => ({ ...current, telephone: event.target.value }))} className="rounded-md border border-outline bg-surface px-3 py-2 text-body-md focus:border-primary focus:ring-primary" dir="ltr" /></label>
          <label className="flex flex-col gap-1.5 text-body-sm"><span>{t('password')} ({t('passwordHint')})</span><input required type="password" minLength={8} maxLength={72} autoComplete="new-password" value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} className="rounded-md border border-outline bg-surface px-3 py-2 text-body-md focus:border-primary focus:ring-primary" /></label>
          <label className="flex flex-col gap-1.5 text-body-sm sm:col-span-2"><span>{t('establishment')}</span><select required value={form.etablissementId || ''} onChange={(event) => setForm((current) => ({ ...current, etablissementId: Number(event.target.value) }))} disabled={establishmentsLoading || !!establishmentsError || !establishments.length} className="rounded-md border border-outline bg-surface px-3 py-2 text-body-md focus:border-primary focus:ring-primary"><option value="" disabled>{t('selectEstablishment')}</option>{establishments.map((item) => <option key={item.id} value={item.id}>{item.code} · {item.nom}</option>)}</select></label>
          <label className="flex flex-col gap-1.5 text-body-sm"><span>{t('functionOptional')}</span><input maxLength={100} value={form.fonction} onChange={(event) => setForm((current) => ({ ...current, fonction: event.target.value }))} className="rounded-md border border-outline bg-surface px-3 py-2 text-body-md focus:border-primary focus:ring-primary" /></label>
          <label className="flex flex-col gap-1.5 text-body-sm"><span>{t('serviceOptional')}</span><input maxLength={100} value={form.service} onChange={(event) => setForm((current) => ({ ...current, service: event.target.value }))} className="rounded-md border border-outline bg-surface px-3 py-2 text-body-md focus:border-primary focus:ring-primary" /></label>
          <div className="flex flex-wrap gap-3 sm:col-span-2"><button type="submit" disabled={submitting || checking || !adminVerified || !establishments.length || !!establishmentsError} className="rounded-md bg-primary px-4 py-2.5 font-label text-label-md text-on-primary hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50">{submitting ? t('creatingAccount') : t('createResponsable')}</button><button type="button" disabled={submitting} onClick={() => { setShowResponsableForm(false); setFormError(null) }} className="rounded-md border border-outline px-4 py-2.5 font-label text-label-md disabled:opacity-50">{t('cancel')}</button></div>
        </form>
      </section>}
      <div className="space-y-5">
        <AccountDirectory title={t('responsableDirectory')} accounts={createdAccounts} managersOnly />
        <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm sm:p-6"><h3 className="font-title text-title-md">{t('establishments')}</h3>{establishmentsError ? <p className="mt-3 text-body-sm text-danger" role="alert">{establishmentsError}</p> : establishments.length ? <ul className="mt-3 grid gap-3 sm:grid-cols-2">{establishments.map((item) => <li key={item.id} className="rounded-lg border border-outline-variant bg-surface-container-low p-3"><EstablishmentAvatar name={item.nom} code={item.code} /></li>)}</ul> : establishmentsLoading ? <p role="status" className="mt-3 text-body-sm text-on-surface-variant">{t('loading')}</p> : <p className="mt-3 text-body-sm text-on-surface-variant">{t('noEstablishments')}</p>}</section>
      </div>
    </div>
  )
  else if (section === 'utilisateurs') content = <AccountDirectory title="Gestion des utilisateurs" accounts={[{...user, source: 'Compte connecté'}, ...createdAccounts]} />
  else if (section === 'profil') content = (
    <ProfileCard name={`${user.prenom} ${user.nom}`} role={roleLabel} email={user.email} fields={[[t('userId'),user.id],[t('firstName'),user.prenom],[t('lastName'),user.nom],[t('email'),user.email],[t('accountRole'),roleLabel],[t('phone'),user.telephone || '—']]} />
  )
  else content = <NotImplementedPanel title={t('notImplementedTitle')} />

  return <PortalLayout title={t(titleKey)} description={t('adminDashboardIntro')} roleLabel={roleLabel} navigation={nav}>{adminVerified && !checking && !pageError && <CampusBanner title={section === 'dashboard' ? t('welcomeAdmin', { name:user.prenom }) : t(titleKey)} subtitle={t('adminDashboardIntro')} codes={['IIT','ISB','ISA']} icon={nav.find(n=>n.to===location.pathname)?.icon ?? 'space_dashboard'} />}{content}</PortalLayout>
}
