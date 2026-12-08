import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'

export interface PortalNavItem {
  to: string
  label: string
  icon: string
  end?: boolean
  group?: string
}

interface Props {
  title: string
  description: string
  roleLabel: string
  navigation: PortalNavItem[]
  children: ReactNode
}

export function PortalLayout({ title, description, roleLabel, navigation, children }: Props) {
  const { t } = useApp()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const accountMenuRef = useRef<HTMLDivElement>(null)
  const accountButtonRef = useRef<HTMLButtonElement>(null)
  const name = `${user?.prenom ?? ''} ${user?.nom ?? ''}`.trim() || user?.email || ''
  const initials = `${user?.prenom?.[0] ?? ''}${user?.nom?.[0] ?? ''}`.toUpperCase() || 'U'
  const profilePath = user?.role === 'ADMIN' ? '/admin/profil' : user?.role === 'CANDIDAT' ? '/candidat/profil' : '/responsable/profil'
  const activeItem = navigation.find((item) => item.to === location.pathname)
  const homeItem = navigation[0]

  useEffect(() => {
    if (!accountMenuOpen) return
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !accountMenuRef.current?.contains(event.target)) setAccountMenuOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAccountMenuOpen(false)
        accountButtonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [accountMenuOpen])

  const sidebar = (
    <aside className="sc-sidebar flex h-full w-72 shrink-0 flex-col justify-between border-e border-outline-variant bg-surface p-3 lg:w-64">
      <div className="flex min-h-0 flex-col gap-4">
        <div className="flex items-center gap-2 px-2 py-1.5">
          <Logo size={28} />
          <span className="font-title text-title-md text-on-surface">{t('appName')}</span>
        </div>
        <div className="rounded-md bg-surface-container-low px-3 py-2">
          <p className="font-label text-label-md text-primary">{roleLabel}</p>
          <p className="mt-0.5 truncate text-body-sm text-on-surface-variant">{user?.email}</p>
        </div>
        <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto" aria-label={t('workspaceNavigation')}>
          {navigation.map((item, index) => (
            <Fragment key={item.to}>
              {item.group && (index === 0 || item.group !== navigation[index - 1]?.group) && <p className="px-2.5 pt-2 font-label text-label-sm uppercase tracking-wide text-on-surface-variant">{item.group}</p>}
              <NavLink
                to={item.to}
                end={item.end ?? true}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) => `flex items-center gap-2.5 rounded-md px-2.5 py-2 text-start text-body-sm transition-colors ${isActive ? 'bg-primary-container font-semibold text-on-primary-container' : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'}`}
              >
                <Icon name={item.icon} size={18} />
                <span>{item.label}</span>
              </NavLink>
            </Fragment>
          ))}
        </nav>
      </div>

      <div className="flex flex-col gap-2 border-t border-outline-variant pt-3">
        <div className="flex min-w-0 items-center gap-2.5 px-2 py-1.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary font-label text-label-md text-on-primary">{initials}</div>
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-label text-label-lg leading-tight text-on-surface">{name}</span>
            <span className="truncate text-body-sm text-on-surface-variant">{roleLabel}</span>
          </div>
        </div>
        <button type="button" onClick={() => { logout(); navigate('/', { replace: true }) }} className="flex items-center gap-2 rounded-md px-2.5 py-2 text-start text-body-sm text-danger hover:bg-danger-container">
          <Icon name="logout" size={18} />{t('logout')}
        </button>
      </div>
    </aside>
  )

  return (
    <div className="flex min-h-screen bg-background text-on-surface">
      <div className="sticky top-0 hidden h-screen shrink-0 lg:block">{sidebar}</div>
      {menuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          {sidebar}
          <button type="button" aria-label={t('close')} className="flex-1 bg-black/40" onClick={() => setMenuOpen(false)} />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-outline-variant bg-surface/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button type="button" onClick={() => setMenuOpen(true)} aria-label={t('menu')} className="rounded-md p-1.5 text-on-surface hover:bg-surface-container lg:hidden"><Icon name="menu" /></button>
            <div className="min-w-0">
              <p className="truncate font-title text-title-md text-on-surface">{title}</p>
              <p className="truncate text-body-sm text-on-surface-variant">{roleLabel}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <div ref={accountMenuRef} className="relative border-s border-outline-variant ps-2 sm:ps-3">
              <button
                ref={accountButtonRef}
                type="button"
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                aria-label={name}
                onClick={() => setAccountMenuOpen((open) => !open)}
                className="flex max-w-48 items-center gap-2 rounded-md p-1.5 text-start hover:bg-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary sm:max-w-64"
              >
                <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary font-label text-label-md text-on-primary">{initials}</span>
                <span className="max-w-24 truncate text-body-sm font-medium text-on-surface sm:max-w-40">{name}</span>
                <Icon name="expand_more" size={18} className="shrink-0 text-on-surface-variant" />
              </button>
              {accountMenuOpen && <div role="menu" aria-label={t('accountMenu')} className="absolute end-0 top-full z-30 mt-2 w-48 rounded-lg border border-outline-variant bg-surface p-1.5 shadow-lg">
                <Link role="menuitem" to={profilePath} onClick={() => setAccountMenuOpen(false)} className="block rounded-md px-3 py-2 text-body-sm text-on-surface hover:bg-surface-container-low">{t('myProfile')}</Link>
                <button role="menuitem" type="button" onClick={() => { setAccountMenuOpen(false); logout(); navigate('/auth?tab=login', { replace: true }) }} className="block w-full rounded-md px-3 py-2 text-start text-body-sm text-danger hover:bg-danger-container">{t('logout')}</button>
              </div>}
            </div>
          </div>
        </header>
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <section>
            {activeItem && homeItem && activeItem.to !== homeItem.to && <nav aria-label={t('breadcrumb')} className="mb-2 flex items-center gap-2 text-body-sm text-on-surface-variant"><Link to={homeItem.to} className="hover:text-primary">{homeItem.label}</Link><Icon name="chevron_right" size={15} /><span aria-current="page">{activeItem.label}</span></nav>}
            <h1 className="font-title text-headline-sm sm:text-headline-md">{title}</h1>
            <p className="mt-2 max-w-3xl text-body-md text-on-surface-variant">{description}</p>
          </section>
          {children}
        </main>
      </div>
    </div>
  )
}
