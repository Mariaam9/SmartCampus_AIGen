import { useState } from 'react'
import { Icon } from './Icon'
import { schoolLogos } from './AcademicBrand'

export function EstablishmentAvatar({ name, code, logoUrl }: { name: string; code: string; logoUrl?: string | null }) {
  const [imageFailed, setImageFailed] = useState(false)
  const initials = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase('fr-FR')).join('') || 'ÉT'
  const imageUrl = schoolLogos[code.toUpperCase()] || logoUrl
  const showLogo = Boolean(imageUrl && !imageFailed)
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span aria-hidden="true" className="relative flex h-16 w-20 shrink-0 items-center justify-center overflow-visible rounded-xl bg-white font-title text-title-md text-on-primary-container">
        {showLogo ? <img src={imageUrl!} alt="" onError={() => setImageFailed(true)} className="h-full w-full rounded-xl object-contain p-1" /> : initials}
        {!showLogo && <Icon name="account_balance" size={15} className="absolute -bottom-1 -end-1 rounded-full bg-surface p-0.5 text-primary" />}
      </span>
      <div className="min-w-0"><p className="truncate font-title text-title-md">{name}</p><p className="text-body-sm text-on-surface-variant">{code}</p></div>
    </div>
  )
}
