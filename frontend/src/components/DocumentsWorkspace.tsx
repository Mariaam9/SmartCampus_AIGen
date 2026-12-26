import { useCallback, useEffect, useRef, useState } from 'react'
import type { EstablishmentSummary } from '../api/portal'
import { documentsApi, type DocumentRow } from '../api/documents'
import { Icon } from './Icon'
import { SchoolLogo } from './AcademicBrand'

type Institution = EstablishmentSummary & { formations?: Array<{ id: number; nom: string }> }
const accept = '.pdf,.docx,.txt,.md'
export function DocumentsWorkspace({ institution }: { institution: Institution }) {
  const input = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<File[]>([])
  const [docs, setDocs] = useState<DocumentRow[]>([])
  const [search, setSearch] = useState('')
  const [type, setType] = useState('Programme universitaire')
  const [formationId, setFormationId] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<DocumentRow | null>(null)
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [editFormation, setEditFormation] = useState('')
  const refresh = useCallback(async () => {
    setDocs(await documentsApi.list())
  }, [])
  useEffect(() => {
    let active = true
    let running = false
    async function poll() {
      if (running) return
      running = true
      try { const data = await documentsApi.list(); if (active) setDocs(data) }
      catch (e) { if (active) setError(e instanceof Error ? e.message : 'Consultation impossible.') }
      finally { running = false }
    }
    void poll()
    const timer = setInterval(() => { void poll() }, 3000)
    return () => { active = false; clearInterval(timer) }
  }, [])
  const action = async (fn: () => Promise<unknown>, message: string) => {
    setBusy(true); setError(''); setNotice('')
    try { await fn(); setNotice(message); await refresh() }
    catch (e) { setError(e instanceof Error ? e.message : 'Opération impossible.') }
    finally { setBusy(false) }
  }
  const filtered = docs.filter(d => `${d.nom} ${d.type}`.toLowerCase().includes(search.trim().toLowerCase()))
  return <section className="sc-panel">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="sc-panel-heading"><Icon name="folder_open" size={25}/>Gestion des documents officiels</h2><p className="text-body-sm text-on-surface-variant">Importez, indexez et publiez les documents de votre établissement.</p></div><div className="flex items-center gap-3"><SchoolLogo code={institution.code}/><strong>{institution.code}</strong></div></div>
    <div className="sc-info-notice"><Icon name="info"/><p>Les fichiers sont enregistrés en brouillon. Le traitement s'effectue automatiquement en arrière-plan. Publiez uniquement un document vérifié et indexé. Une modification remet le document en brouillon ; republiez après traitement. Le retrait supprime les vecteurs et conserve l’historique.</p></div>
    {notice && <p role="status">{notice}</p>}{error && <p role="alert" className="text-red-600">{error}</p>}
    <div className="sc-document-select"><Icon name="upload_file" size={36}/><strong>Importer des documents</strong><span>PDF textuel, DOCX, TXT ou Markdown — 10 Mo par fichier.</span>
      <label>Catégorie <input value={type} onChange={e=>setType(e.target.value)} maxLength={100}/></label>
      <label>Formation (facultative) <select value={formationId} onChange={e=>setFormationId(e.target.value)}><option value="">Document de l'établissement</option>{institution.formations?.map(f=><option key={f.id} value={f.id}>{f.nom}</option>)}</select></label>
      <input ref={input} type="file" multiple accept={accept} className="sr-only" aria-label="Sélectionner des documents" onChange={e=>{setFiles(Array.from(e.target.files ?? [])); e.target.value=''}}/>
      <button type="button" className="sc-outline-btn" disabled={busy} onClick={()=>input.current?.click()}>Sélectionner des fichiers</button>
      {files.length>0 && <p>{files.map(f=>f.name).join(', ')}</p>}
      <button type="button" className="sc-primary-action" disabled={busy || !files.length || !type.trim()} onClick={()=>void action(async()=>{
        if(files.length>50 || files.some(f=>f.size>10*1024*1024)) throw new Error('Maximum 50 fichiers de 10 Mo chacun.')
        const result=await documentsApi.upload(files,type.trim(),formationId); setFiles([])
        if(result.failed) throw new Error(`${result.queued} accepté(s), ${result.failed} refusé(s) : ${result.results.filter(r=>r.status==='FAILED').map(r=>r.error).join('; ')}`)
      },'Documents enregistrés. Indexation en cours ou en attente.')}>Importer et indexer</button>
    </div>
    <div className="sc-filter-grid"><label>Rechercher<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Nom ou catégorie"/></label><button type="button" className="sc-outline-btn" disabled={busy} onClick={()=>void action(refresh,'Liste actualisée.')}>Actualiser</button></div>
    {editing && <div className="sc-panel"><h3>Modifier {editing.nom}</h3><label>Nom <input value={name} onChange={e=>setName(e.target.value)} maxLength={255}/></label><label>Catégorie <input value={category} onChange={e=>setCategory(e.target.value)} maxLength={100}/></label><label>Formation <select value={editFormation} onChange={e=>setEditFormation(e.target.value)}><option value="">Document de l’établissement</option>{institution.formations?.map(f=><option key={f.id} value={f.id}>{f.nom}</option>)}</select></label><label>Description <textarea value={description} onChange={e=>setDescription(e.target.value)} maxLength={1000}/></label><div className="flex flex-wrap gap-2"><button className="sc-primary-action" disabled={busy || !name.trim() || !category.trim()} onClick={()=>void action(async()=>{await documentsApi.update(editing.id,{nom:name.trim(),type:category.trim(),description,formationId:editFormation ? Number(editFormation) : null});setEditing(null)},'Métadonnées enregistrées. Si elles ont changé, attendre l’indexation puis republier.')}>Enregistrer</button><button className="sc-outline-btn" onClick={()=>setEditing(null)}>Annuler</button></div></div>}
    <div className="sc-table-wrap"><table className="sc-table"><thead><tr><th>Document</th><th>Version</th><th>Traitement</th><th>Publication</th><th>Actions</th></tr></thead><tbody>
      {filtered.map(d=>{const v=d.versions[0]; const p=v?.traitements[0];return <tr key={d.id}><td><strong>{d.nom}</strong><p>{d.type}</p><p>{institution.formations?.find(f=>f.id===d.formationId)?.nom ?? (d.formationId == null ? "Établissement" : `Formation #${d.formationId}`)}</p></td><td>{v?.version ?? '—'}<details><summary>Historique</summary>{d.versions.map(x=><p key={x.id}>v{x.version} — {x.nomFichier} — {x.traitements[0]?.statut ?? 'Non traité'}</p>)}</details></td><td><span className="sc-pill">{p?.statut ?? 'Non traité'}</span>{p?.statut==='ECHEC' && <p>{p.erreur}</p>}</td><td>{d.statutPublication}</td><td><div className="flex flex-wrap gap-2">
        <button className="sc-outline-btn" disabled={busy} onClick={()=>{setEditing(d);setName(d.nom);setCategory(d.type);setDescription(d.description ?? '');setEditFormation(d.formationId == null ? '' : String(d.formationId))}}>Modifier</button>
        <label className="sc-outline-btn">Nouvelle version<input aria-label={`Nouvelle version de ${d.nom}`} type="file" accept={accept} disabled={busy} className="sr-only" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void action(()=>documentsApi.version(d.id,f),'Nouvelle version en attente d’indexation.')}}/></label>
        <button className="sc-outline-btn" disabled={busy || p?.statut!=='TERMINE' || d.statutPublication==='PUBLIE'} onClick={()=>void action(()=>documentsApi.update(d.id,{statutPublication:'PUBLIE'}),'Document publié.')}>Publier</button>
        {d.statutPublication==='PUBLIE' && <button className="sc-outline-btn" disabled={busy} onClick={()=>void action(()=>documentsApi.update(d.id,{statutPublication:'BROUILLON'}),'Document dépublié.')}>Dépublier</button>}
        {p?.statut==='ECHEC' && <button className="sc-outline-btn" disabled={busy} onClick={()=>void action(()=>documentsApi.retry(d.id),'Traitement relancé.')}>Relancer</button>}
        <button className="sc-outline-btn" disabled={busy} onClick={()=>{if(window.confirm(`Retirer ${d.nom} ?`))void action(()=>documentsApi.remove(d.id),'Document retiré du chatbot et vecteurs supprimés. Historique conservé.')}}>Retirer</button>
      </div></td></tr>})}
      {!filtered.length && <tr><td colSpan={5}>Aucun document.</td></tr>}
    </tbody></table></div>
  </section>
}
