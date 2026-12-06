import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { User } from '../api/types'
import { Icon } from './Icon'
import { SchoolLogo } from './AcademicBrand'

export type DirectoryAccount = User & { institution?: string; source: string }
const roles = { ADMIN: 'Administrateur', RESPONSABLE: 'Responsable', CANDIDAT: 'Candidat' } as const

/** Only the authenticated account and successful registration responses are known to this UI. */
export function AccountDirectory({ title, accounts, managersOnly = false }: { title: string; accounts: DirectoryAccount[]; managersOnly?: boolean }) {
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [school, setSchool] = useState('')
  const filtered = useMemo(() => accounts.filter(account => {
    const q = search.trim().toLocaleLowerCase()
    return (!q || `${account.prenom} ${account.nom} ${account.email}`.toLocaleLowerCase().includes(q)) && (!role || account.role === role) && (!school || account.institution === school)
  }), [accounts, search, role, school])
  return <section className="sc-panel">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="sc-panel-heading"><Icon name={managersOnly ? 'badge' : 'group'} size={25}/>{title}</h2><p className="text-body-sm text-on-surface-variant">{managersOnly ? 'Consultez les responsables dont la création a été confirmée par le serveur pendant cette session.' : 'Consultez votre compte et les responsables créés pendant cette session.'}</p></div>
      {!managersOnly && <Link to="/admin/responsables" className="sc-primary-action"><Icon name="person_add"/>Créer un responsable</Link>}
    </div>
    <div className="sc-info-notice" role="status"><Icon name="info"/><div><strong>Annuaire global : pas encore implémenté</strong><p>Le serveur ne fournit pas la liste complète des comptes, ni les opérations de modification, de désactivation ou de suppression. Les lignes ci-dessous ne constituent pas un inventaire de la base. Elles sont perdues de cette vue après rechargement, sans supprimer les comptes du serveur.</p></div></div>
    <div className="sc-filter-grid">
      <label>Rechercher<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Nom, prénom ou e-mail…"/></label>
      {!managersOnly && <label>Rôle<select value={role} onChange={e=>setRole(e.target.value)}><option value="">Tous les rôles</option>{Object.entries(roles).map(([key,value])=><option key={key} value={key}>{value}</option>)}</select></label>}
      <label>Établissement<select value={school} onChange={e=>setSchool(e.target.value)}><option value="">Tous les établissements</option>{[...new Set(accounts.flatMap(a=>a.institution?[a.institution]:[]))].sort().map(code=><option key={code}>{code}</option>)}</select></label>
      <button type="button" className="sc-outline-btn" onClick={()=>{setSearch('');setRole('');setSchool('')}}><Icon name="restart_alt" size={18}/> Réinitialiser</button>
    </div>
    <div className="sc-table-wrap"><table className="sc-table"><thead><tr><th>Utilisateur</th><th>E-mail</th><th>Rôle</th><th>Établissement</th><th>Information disponible</th></tr></thead><tbody>{filtered.map(a=><tr key={a.id}><td><div className="flex items-center gap-2"><span className="sc-account-initials">{`${a.prenom?.[0] ?? ''}${a.nom?.[0] ?? ''}`.toUpperCase() || 'U'}</span><strong>{a.prenom} {a.nom}</strong></div></td><td>{a.email}</td><td><span className="sc-pill">{roles[a.role]}</span></td><td>{a.institution ? <div className="flex items-center gap-2"><SchoolLogo code={a.institution}/><span>{a.institution}</span></div> : '—'}</td><td>{a.source}</td></tr>)}{!filtered.length && <tr><td colSpan={5}><div className="sc-empty-state"><Icon name="group" size={32}/><strong>{accounts.length ? 'Aucun résultat pour ces filtres' : 'Aucune création confirmée dans cette session'}</strong><span>L’annuaire historique sera disponible après raccordement de son API.</span></div></td></tr>}</tbody></table></div>
    <p className="mt-3 text-body-sm text-on-surface-variant" aria-live="polite">{filtered.length} compte(s) affiché(s) parmi {accounts.length} compte(s) connu(s) de cette vue.</p>
  </section>
}
