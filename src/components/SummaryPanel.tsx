import { ArrowDownToLine, CheckCircle2, FolderOpen, ListChecks, TriangleAlert, XCircle } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { t } from '../lib/i18n'
import { summarizeMatches } from '../lib/matcher'
import { Badge, Card } from './ui'

export function SummaryPanel() {
  const language = useAppStore((state) => state.language)
  const source = useAppStore((state) => state.source)
  const destination = useAppStore((state) => state.destination)
  const selectedExtensions = useAppStore((state) => state.selectedExtensions)
  const tokens = useAppStore((state) => state.selectionTokens)
  const results = useAppStore((state) => state.results)
  const summary = summarizeMatches(results)
  return <aside className="summary-panel"><div className="summary-header"><span className="eyebrow">{language === 'id' ? 'LIVE SUMMARY' : 'LIVE SUMMARY'}</span><ListChecks size={17} /></div>
    <div className="summary-folders"><div><span className="summary-folder-icon"><FolderOpen size={16} /></span><span><small>{t(language, 'source')}</small><strong>{source.name || (language === 'id' ? 'Belum dipilih' : 'Not selected')}</strong></span></div><ArrowDownToLine size={15} /><div><span className="summary-folder-icon destination"><FolderOpen size={16} /></span><span><small>{t(language, 'destination')}</small><strong>{destination.name || (language === 'id' ? 'Belum dipilih' : 'Not selected')}</strong></span></div></div>
    <div className="summary-stat-list"><div><span>{language === 'id' ? 'Tipe file' : 'File types'}</span><strong>{selectedExtensions.length || 0}</strong></div><div><span>{language === 'id' ? 'Input pilihan' : 'Selection inputs'}</span><strong>{tokens.length}</strong></div><div><span>{language === 'id' ? 'File sumber' : 'Source files'}</span><strong>{source.fileCount.toLocaleString()}</strong></div></div>
    {results.length > 0 && <div className="summary-results"><SummaryLine icon={<CheckCircle2 size={15} />} label={t(language, 'found')} value={summary.found} tone="green" /><SummaryLine icon={<XCircle size={15} />} label={t(language, 'missing')} value={summary.missing} tone="red" /><SummaryLine icon={<TriangleAlert size={15} />} label={t(language, 'duplicate')} value={summary.duplicate} tone="amber" /><SummaryLine icon={<TriangleAlert size={15} />} label={t(language, 'ambiguous')} value={summary.ambiguous} tone="purple" /></div>}
    <Card className="privacy-card"><span className="privacy-pulse" /><p>{t(language, 'privacy')}</p></Card>
  </aside>
}

function SummaryLine({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: number; tone: 'green' | 'red' | 'amber' | 'purple' }) {
  return <div className="summary-result-line"><span className={`summary-result-icon ${tone}`}>{icon}</span><span>{label}</span><strong>{value}</strong></div>
}
