import { useRef, useState } from 'react'
import type { EstablishmentSummary } from '../api/portal'
import { Icon } from './Icon'
import { SchoolLogo } from './AcademicBrand'

/** Local file preparation only: no document upload endpoint exists in this version. */
export function DocumentsWorkspace({ institution }: { institution: EstablishmentSummary }) {
  const input = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<File[]>([])
  const [search, setSearch] = useState('')
  const filtered = files.filter(file=>file.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
  const fileKey = (file: File) => JSON.stringify([file.name, file.size, file.lastModified])
  return <section className="sc-panel">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="sc-panel-heading"><Icon name="folder_open" size={25}/>Gestion des documents officiels</h2><p className="text-body-sm text-on-surface-variant">Préparez les documents de votre établissement pour un futur dépôt.</p></div><div className="flex items-center gap-3"><SchoolLogo code={institution.code}/><strong>{institution.code}</strong></div></div>
    <div className="sc-info-notice" role="status"><Icon name="info"/><div><strong>Dépôt serveur : pas encore implémenté</strong><p>La sélection ci-dessous reste locale et temporaire. Aucun document n’est envoyé, enregistré dans PostgreSQL, publié ni indexé. La synchronisation et le traitement seront effectués automatiquement par le service documentaire lorsqu’il sera raccordé.</p></div></div>
    <div className="sc-document-select"><Icon name="upload_file" size={36}/><strong>Préparer des documents</strong><span>Choisissez les fichiers depuis votre ordinateur. La sélection disparaît en quittant cette page.</span><input ref={input} type="file" multiple className="sr-only" aria-label="Sélectionner des documents locaux" onChange={e=>{const selected=Array.from(e.target.files ?? []);setFiles(previous=>Array.from(new Map([...previous,...selected].map(file=>[fileKey(file),file])).values()));e.target.value=''}}/><button type="button" className="sc-primary-action" onClick={()=>input.current?.click()}><Icon name="add"/>Sélectionner des fichiers</button></div>
    <div className="sc-filter-grid"><label>Rechercher dans la sélection<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Nom du document…"/></label><button type="button" className="sc-outline-btn" onClick={()=>{setSearch('');setFiles([])}} disabled={!files.length}>Vider la sélection</button></div>
    <div className="sc-table-wrap"><table className="sc-table"><thead><tr><th>Document</th><th>Taille</th><th>Établissement</th><th>État</th><th>Action locale</th></tr></thead><tbody>{filtered.map(file=><tr key={fileKey(file)}><td><Icon name="description" className="text-primary me-2"/>{file.name}</td><td>{(file.size/1024).toLocaleString('fr-FR',{maximumFractionDigits:1})} Ko</td><td>{institution.code}</td><td><span className="sc-pill">Non envoyé</span></td><td><button type="button" className="sc-outline-btn" aria-label={`Retirer ${file.name} de la sélection`} onClick={()=>setFiles(previous=>previous.filter(item=>fileKey(item)!==fileKey(file)))}><Icon name="close" size={18}/> Retirer</button></td></tr>)}{!filtered.length && <tr><td colSpan={5}><div className="sc-empty-state"><Icon name="folder_open" size={32}/><strong>{files.length ? 'Aucun résultat' : 'Aucun fichier sélectionné'}</strong><span>Les documents publiés ne peuvent pas encore être consultés depuis cette version.</span></div></td></tr>}</tbody></table></div>
    <p className="mt-3 text-body-sm text-on-surface-variant" aria-live="polite">{files.length} fichier(s) dans la sélection locale.</p>
  </section>
}
