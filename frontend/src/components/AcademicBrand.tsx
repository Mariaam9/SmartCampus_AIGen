import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from './Icon'

export const schoolLogos: Record<string, string> = { IIT: '/branding/iit.webp', ISB: '/branding/isb.webp', ISA: '/branding/isa.webp' }
export function SchoolLogo({ code }: { code: string }) {
  const src = schoolLogos[code.toUpperCase()]
  return <span className="sc-school-logo">{src ? <img src={src} alt={code} /> : <Icon name="account_balance" size={30} />}</span>
}
export function CampusBanner({ title, subtitle, codes, icon = 'school' }: { title: string; subtitle: string; codes?: string[]; icon?: string }) {
  return <section className="sc-campus-banner"><div className="sc-banner-copy"><Icon name={icon} size={32} /><h2>{title}</h2><p>{subtitle}</p>{codes && <div className="sc-brand-row">{codes.filter(code => schoolLogos[code.toUpperCase()]).map(code => <SchoolLogo key={code} code={code} />)}</div>}</div></section>
}
export function Metric({ label, value, icon }: { label: string; value: ReactNode; icon: string }) {
  return <div className="sc-metric"><span className="sc-icon-tile"><Icon name={icon} size={27} /></span><div><p>{label}</p><strong>{value}</strong></div></div>
}
export function QuickLink({ to, icon, children }: { to: string; icon: string; children: ReactNode }) {
  return <Link className="sc-quick-link" to={to}><span className="sc-icon-tile"><Icon name={icon} size={24} /></span><span>{children}</span><Icon name="chevron_right" size={18} /></Link>
}
export function formationIcon(name = '') {
  const n = name.toLocaleLowerCase()
  if (/civil|architecture/.test(n)) return 'architecture'
  if (/mécan|industri|mecatron/.test(n)) return 'engineering'
  if (/procéd|énerg/.test(n)) return 'science'
  if (/informat|logiciel|data|cyber|iot|intelligence/.test(n)) return 'computer'
  if (/business|gestion|financ|compt|marketing|management/.test(n)) return 'monitoring'
  return 'school'
}
export function ProfileCard({ name, role, email, fields, code }: { name: string; role: string; email: string; fields: [string, ReactNode][]; code?: string }) {
  return <div className="sc-profile-grid"><section className="sc-panel sc-profile-summary"><span className="sc-avatar">{name.split(/\s+/).filter(Boolean).slice(0,2).map(n => n[0]).join('').toUpperCase()}</span><h2>{name}</h2><span className="sc-pill">{role}</span><p className="break-all">{email}</p>{code && <SchoolLogo code={code} />}</section><section className="sc-panel"><h2 className="sc-panel-heading"><Icon name="person" /> Informations du compte</h2><dl className="sc-profile-fields">{fields.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value ?? '—'}</dd></div>)}</dl></section></div>
}
