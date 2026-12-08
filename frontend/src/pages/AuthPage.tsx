import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ApiError, KEYS, storage } from '../api/client'
import { Icon } from '../components/Icon'
import { SchoolLogo } from '../components/AcademicBrand'
import { ThemeToggle } from '../components/ThemeToggle'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import type { Role } from '../api/types'

type Tab = 'register' | 'login' | 'forgot'
const destination = (role: Role) => role === 'ADMIN' ? '/admin' : role === 'RESPONSABLE' ? '/responsable' : '/chat'

function Field({ label, children, icon }: { label: string; children: ReactNode; icon?: string }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="font-label text-label-md text-on-surface">{label}</span>
      {icon ? <span className="sc-field-with-icon"><Icon name={icon} />{children}</span> : children}
    </label>
  )
}
const inputCls =
  'rounded-md border border-outline bg-surface px-3 py-2 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-primary'

export default function AuthPage() {
  const { t } = useApp()
  const { user, login, register } = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const preRegistration = params.get('intent') === 'preinscription'
  const target = (role: Role) => role === 'CANDIDAT' && preRegistration ? '/chat?intent=preinscription' : destination(role)
  const tab: Tab = (['register', 'login', 'forgot'] as const).find((x) => x === params.get('tab')) ?? 'login'
  const [showPassword, setShowPassword] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const hasVisitorChat = !!storage.get(KEYS.visitorToken) && !!storage.get(KEYS.visitorChat)

  const [form, setForm] = useState({ prenom: '', nom: '', email: '', telephone: '', password: '', cgu: false })
  const set = (k: keyof typeof form) => (e: { target: { value: string; checked?: boolean; type?: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? !!e.target.checked : e.target.value }))

  if (user) return <Navigate to={target(user.role)} replace />

  const goTab = (x: Tab) => { setParams(preRegistration ? { tab: x, intent: 'preinscription' } : { tab: x }); setError(null); setInfo(null); setShowPassword(false); setConfirmation('') }

  const explain = (e: unknown) => {
    if (e instanceof Error && e.message === 'ONLY_CANDIDATES') return t('onlyCandidates')
    if (e instanceof ApiError) {
      if (e.status === 0) return t('errNetwork')
      if (e.status === 409) return t('errEmailTaken')
      if (tab === 'register' && e.status === 401 && /visitor|session/i.test(e.message)) return t('visitorTransferExpired')
      if (e.status === 401) return t('errBadCredentials')
      if (e.status === 400) return e.message || t('errInvalid')
    }
    return t('errGeneric')
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (tab === 'register' && confirmation !== form.password) { setError('Les mots de passe ne correspondent pas.'); return }
    setBusy(true)
    try {
      if (tab === 'register') {
        const role = await register({ prenom: form.prenom.trim(), nom: form.nom.trim(), email: form.email, password: form.password, telephone: form.telephone.trim() })
        navigate(target(role), { replace: true })
      } else {
        const role = await login(form.email, form.password)
        navigate(target(role), { replace: true })
      }
    } catch (err) {
      setError(explain(err))
    } finally {
      setBusy(false)
    }
  }

  const tabBtn = (mode: 'login' | 'register', label: string) => <button type="button" disabled={busy} aria-pressed={tab === mode} onClick={()=>goTab(mode)} className={tab === mode ? 'sc-auth-tab active' : 'sc-auth-tab'}><Icon name={mode === 'login' ? 'login' : 'person_add'} size={20} />{label}</button>
  return (
    <div className="sc-auth-shell">
      <div className="sc-auth-campus"><div className="sc-auth-campus-title"><Icon name="school" size={42}/><span>SmartCampus AI</span><p>Plateforme agentique d’orientation universitaire</p></div><div className="sc-auth-brands">{['IIT','ISB','ISA'].map(code=><SchoolLogo key={code} code={code} />)}</div></div>
      <div className="sc-auth-side">
      <div className="sc-auth-tools"><Link to="/" className="inline-flex items-center gap-2 text-body-sm text-primary"><Icon name="arrow_back" size={18} />{t('backToChat')}</Link><ThemeToggle /></div>
      <main className="sc-auth-card">
        <div className="sc-auth-mark"><Icon name="school" size={58}/><h1>{t('appName')}</h1><span /></div>
        <div className={`sc-auth-switch ${tab === 'register' ? 'is-register' : ''}`} aria-label="Authentification">{tabBtn('login',t('tabLogin'))}{tabBtn('register',t('tabRegister'))}</div>
        {preRegistration && <p className="mb-4 rounded-md bg-secondary-container p-3 text-body-sm text-on-secondary-container">{t('preRegistrationAuthRequired')}</p>}

        {error && (
          <p role="alert" className="mb-4 flex items-center gap-2 rounded-md bg-danger-container px-3 py-2 text-body-sm text-on-danger-container">
            <Icon name="error" size={16} />{error}
          </p>
        )}

        {tab === 'register' && (
          <form onSubmit={submit} className="flex flex-col gap-3.5">
            {hasVisitorChat && (
              <div className="flex items-start gap-2.5 rounded-md bg-secondary-container p-3 text-body-sm text-on-secondary-container">
                <Icon name="auto_awesome" size={18} className="mt-0.5 shrink-0" /><span>{t('transferHint')}</span>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('firstName')}><input required maxLength={100} autoComplete="given-name" value={form.prenom} onChange={set('prenom')} className={inputCls} /></Field>
              <Field label={t('lastName')}><input required maxLength={100} autoComplete="family-name" value={form.nom} onChange={set('nom')} className={inputCls} /></Field>
            </div>
            <Field label={t('email')} icon="mail"><input required type="email" autoComplete="email" value={form.email} onChange={set('email')} className={inputCls} /></Field>
            <Field label={t('phone')}><input type="tel" maxLength={30} autoComplete="tel" value={form.telephone} onChange={set('telephone')} className={`${inputCls} tabular-nums`} dir="ltr" /></Field>
            <Field label={`${t('password')} (${t('passwordHint')})`} icon="lock"><span className="sc-password-field"><input required type={showPassword ? "text" : "password"} minLength={8} maxLength={72} autoComplete="new-password" value={form.password} onChange={set('password')} className={inputCls} /><button type="button" aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"} onClick={()=>setShowPassword(v=>!v)}><Icon name={showPassword ? "visibility_off" : "visibility"} /></button></span></Field>
            <Field label="Confirmer le mot de passe" icon="lock"><input required type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={confirmation} onChange={e=>setConfirmation(e.target.value)} className={inputCls} /></Field>
            <label className="flex items-start gap-2 text-body-sm text-on-surface-variant">
              <input required type="checkbox" checked={form.cgu} onChange={set('cgu')} className="mt-1 rounded border-outline text-primary focus:ring-primary" />
              <span>{t('cgu')}</span>
            </label>
            <button type="submit" disabled={busy} className="mt-1 w-full rounded-md bg-primary py-2.5 font-label text-label-lg text-on-primary hover:opacity-95 disabled:opacity-60">
              {busy ? t('loading') : t('createCandidate')}
            </button>
          </form>
        )}

        {tab === 'login' && (
          <form onSubmit={submit} className="flex flex-col gap-4">
            <Field label={t('email')} icon="mail"><input required type="email" autoComplete="email" value={form.email} onChange={set('email')} className={inputCls} /></Field>
            <Field label={t('password')} icon="lock"><span className="sc-password-field"><input required type={showPassword ? "text" : "password"} minLength={8} autoComplete="current-password" value={form.password} onChange={set('password')} className={inputCls} /><button type="button" aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"} onClick={()=>setShowPassword(v=>!v)}><Icon name={showPassword ? "visibility_off" : "visibility"} /></button></span></Field>
            <button type="submit" disabled={busy} className="w-full rounded-md bg-primary py-2.5 font-label text-label-lg text-on-primary hover:opacity-95 disabled:opacity-60">
              {busy ? t('loading') : t('tabLogin')}
            </button>
          </form>
        )}

        {tab === 'forgot' && (
          <form onSubmit={(e) => { e.preventDefault(); setInfo(t('forgotUnavailable')) }} className="flex flex-col gap-4">
            <p className="text-body-sm text-on-surface-variant">{t('forgotInfo')}</p>
            <Field label={t('email')} icon="mail"><input required type="email" value={form.email} onChange={set('email')} className={inputCls} /></Field>
            {info && <p className="rounded-md bg-warning-container px-3 py-2 text-body-sm text-on-warning-container">{info}</p>}
            <button type="submit" className="w-full rounded-md bg-primary py-2.5 font-label text-label-lg text-on-primary">{t('forgotSend')}</button>
          </form>
        )}
      </main>
      </div>
    </div>
  )
}
