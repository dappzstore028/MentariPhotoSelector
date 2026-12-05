import { CircleHelp, Languages, Moon, Sun, SunMedium } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { t } from '../lib/i18n'
import { Button } from './ui'
import { Logo } from './Logo'

export function Header({ onHelp }: { onHelp: () => void }) {
  const language = useAppStore((state) => state.language)
  const theme = useAppStore((state) => state.theme)
  const setLanguage = useAppStore((state) => state.setLanguage)
  const setTheme = useAppStore((state) => state.setTheme)
  const themeIcon = theme === 'dark' ? <Moon size={16} /> : theme === 'light' ? <Sun size={16} /> : <SunMedium size={16} />
  return <header className="topbar">
    <a className="brand-link" href="#top" aria-label="Mentari Project home"><Logo /></a>
    <nav className="topnav" aria-label="Main navigation">
      <a href="#workspace">{t(language, 'navWorkspace')}</a>
      <a href="#how-it-works">{t(language, 'navHow')}</a>
      <button onClick={onHelp}><CircleHelp size={15} />{t(language, 'navHelp')}</button>
    </nav>
    <div className="topbar-actions">
      <Button variant="ghost" size="sm" onClick={() => setLanguage(language === 'id' ? 'en' : 'id')} aria-label="Switch language"><Languages size={16} />{language.toUpperCase()}</Button>
      <Button variant="ghost" size="sm" onClick={() => setTheme(theme === 'dark' ? 'light' : theme === 'light' ? 'system' : 'dark')} aria-label="Switch theme">{themeIcon}</Button>
    </div>
  </header>
}
