import { useApp } from '../context/AppContext'
import { Icon } from './Icon'

export function ThemeToggle({ withLabel = false }: { withLabel?: boolean }) {
  const { theme, toggleTheme, t } = useApp()
  const label = theme === 'dark' ? t('lightMode') : t('darkMode')
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      className="inline-flex items-center gap-1.5 rounded-md bg-surface-container px-3 py-1.5 font-label text-label-md text-on-surface hover:bg-surface-container-high"
    >
      <Icon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} size={16} />
      {withLabel && <span className="hidden sm:inline">{label}</span>}
    </button>
  )
}
