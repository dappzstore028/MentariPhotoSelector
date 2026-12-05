import { Clock3, Files, History } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { t } from '../lib/i18n'
import { formatDate } from '../lib/utils'

export function StatsPanel() {
  const language = useAppStore((state) => state.language)
  const totalProcessed = useAppStore((state) => state.totalProcessed)
  const timeSavedMinutes = useAppStore((state) => state.timeSavedMinutes)
  const lastSessionAt = useAppStore((state) => state.lastSessionAt)
  return <section className="stats-panel"><div className="stats-heading"><span className="eyebrow">{t(language, 'dashboard')}</span><span className="status-dot"><i />{language === 'id' ? 'Lokal aktif' : 'Local mode active'}</span></div><div className="stats-grid">
    <div className="stat-card"><span className="stat-icon amber"><Files size={18} /></span><span className="stat-label">{t(language, 'totalProcessed')}</span><strong>{totalProcessed.toLocaleString(language === 'id' ? 'id-ID' : 'en-US')}</strong></div>
    <div className="stat-card"><span className="stat-icon coral"><Clock3 size={18} /></span><span className="stat-label">{t(language, 'timeSaved')}</span><strong>{timeSavedMinutes} {language === 'id' ? 'mnt' : 'min'}</strong></div>
    <div className="stat-card"><span className="stat-icon purple"><History size={18} /></span><span className="stat-label">{t(language, 'lastSession')}</span><strong className="stat-date">{formatDate(lastSessionAt, language)}</strong></div>
  </div></section>
}
