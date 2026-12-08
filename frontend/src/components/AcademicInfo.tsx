import type { CatalogueEntry } from '../api/catalogue'

/** Only display currencies explicitly stated in the data; do not infer TND. */
export function tariffAmount(tariff: CatalogueEntry) {
  const label = tariff.libelle ?? ''
  const currency = label.match(/\b(TND|EUR)\b/i)?.[1]?.toUpperCase()
  const amount = tariff.montant == null ? NaN : Number(tariff.montant)
  if (!Number.isFinite(amount)) return 'À vérifier'
  return `${new Intl.NumberFormat('fr-TN', { maximumFractionDigits: 2 }).format(amount)} ${currency === 'TND' ? 'DT' : currency === 'EUR' ? '€' : '· devise à vérifier'}${currency && /\/mois/i.test(label) ? ' / mois (indicatif)' : ''}`
}

export function AcademicText({ text }: { text?: string | null }) {
  if (!text) return <span>À vérifier</span>
  return <span className="whitespace-pre-wrap break-words">{text.split(/(https?:\/\/[^\s<>()]+[^\s<>().,;:])/g).map((part, i) => /^https?:\/\//.test(part) ? <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2 break-all">{part}</a> : <span key={i}>{part}</span>)}</span>
}

export function TariffCard({ tariff }: { tariff: CatalogueEntry }) {
  const label = tariff.libelle ?? ''
  const currency = label.match(/\b(TND|EUR)\b/i)?.[1]?.toUpperCase()
  const amount = tariff.montant == null ? NaN : Number(tariff.montant)
  const terms = tariff.modalitesPaiement ?? ''
  const calculated = currency && Number.isFinite(amount) && amount >= 0 && /hypothèse de 9 mensualités/i.test(terms) && /\/mois/i.test(label)
  const fmt = (n: number) => `${new Intl.NumberFormat('fr-TN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} ${currency === 'EUR' ? '€' : 'DT'}`
  const values: [string, number][] = calculated ? [['Trimestre (3 mois)', amount * 3], ['Semestre (50 %)', amount * 4.5], ['Année (9 mois)', amount * 9]] : []
  if (calculated && /remise de 5 %/i.test(terms)) values.push(['Année après remise de 5 %', amount * 9 * .95])
  if (calculated && /droits inscription 800/i.test(terms)) { values.push(['Inscription en supplément', 800]); if (/remise de 5 %/i.test(terms)) values.push(['Total avec remise et inscription', amount * 9 * .95 + 800]) }
  return <article className="sc-tariff rounded-xl border border-outline-variant bg-surface p-4">
    <p className="font-label text-label-md text-on-surface-variant">{label || 'Tarif'}</p>
    <p className="mt-2 font-display text-headline-md text-primary">{tariffAmount(tariff)}</p>
    {values.length > 0 && <><dl className="mt-4 space-y-2 border-t border-outline-variant pt-3">{values.map(([name, value]) => <div key={name} className="flex flex-wrap justify-between gap-2 text-body-sm"><dt>{name}</dt><dd className="font-medium tabular-nums">{fmt(value)}</dd></div>)}</dl><p className="mt-3 text-body-sm text-on-surface-variant">Équivalents estimatifs, pas un échéancier contractuel.</p></>}
    {tariff.dateDebutValidite || tariff.dateFinValidite ? <p className="mt-2 text-body-sm">Validité : {tariff.dateDebutValidite?.slice(0, 10) ?? 'À vérifier'} — {tariff.dateFinValidite?.slice(0, 10) ?? 'À vérifier'}</p> : <p className="mt-2 text-body-sm text-on-surface-variant">Année tarifaire : à vérifier.</p>}
    <details className="mt-3 text-body-sm"><summary className="cursor-pointer font-medium text-primary">Modalités, règles et sources</summary><p className="mt-2 text-on-surface-variant"><AcademicText text={terms}/></p></details>
  </article>
}
