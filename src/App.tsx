import { useEffect, useState } from 'react'
import { AlertCircle, Check, Sparkles, X } from 'lucide-react'
import { Header } from './components/Header'
import { Landing } from './components/Landing'
import { StatsPanel } from './components/StatsPanel'
import { Stepper } from './components/Stepper'
import { SummaryPanel } from './components/SummaryPanel'
import { StepSource } from './components/StepSource'
import { StepFileTypes } from './components/StepFileTypes'
import { StepSelection } from './components/StepSelection'
import { StepReview } from './components/StepReview'
import { SessionHistory } from './components/SessionHistory'
import { HelpModal } from './components/HelpModal'
import { useAppStore } from './store/useAppStore'
import { Button } from './components/ui'

export default function App() {
  const language = useAppStore((state) => state.language)
  const theme = useAppStore((state) => state.theme)
  const step = useAppStore((state) => state.step)
  const onboardingSeen = useAppStore((state) => state.onboardingSeen)
  const setOnboardingSeen = useAppStore((state) => state.setOnboardingSeen)
  const [helpOpen, setHelpOpen] = useState(false)
  const [toast, setToast] = useState<{ message: string; kind: 'info' | 'success' | 'error' } | null>(null)

  useEffect(() => {
    const root = document.documentElement
    const apply = () => {
      const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
      root.dataset.theme = isDark ? 'dark' : 'light'
    }
    apply()
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    query.addEventListener('change', apply)
    return () => query.removeEventListener('change', apply)
  }, [theme])

  useEffect(() => {
    if (!onboardingSeen) setHelpOpen(true)
  }, [onboardingSeen])

  function closeHelp() { setHelpOpen(false); setOnboardingSeen(true) }
  function showMessage(message: string, kind: 'info' | 'success' | 'error' = 'info') { setToast({ message, kind }); window.setTimeout(() => setToast(null), 5200) }
  function scrollWorkspace() { document.querySelector('#workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }

  return <div className="app-shell" id="top"><Header onHelp={() => setHelpOpen(true)} /><main><Landing onStart={scrollWorkspace} /><StatsPanel /><section className="workspace-section" id="workspace"><div className="workspace-heading"><div><span className="eyebrow"><Sparkles size={13} />MENTARI WORKSPACE</span><h2>{language === 'id' ? 'Sesi pemilihan baru' : 'New selection session'}</h2></div><span className="workspace-note">{language === 'id' ? 'Semua perubahan tersimpan otomatis' : 'Changes are saved automatically'}</span></div><Stepper /><div className="workspace-layout"><div className="workspace-main">{step === 1 && <StepSource onMessage={showMessage} />}{step === 2 && <StepFileTypes />}{step === 3 && <StepSelection onMessage={showMessage} />}{step === 4 && <StepReview onMessage={showMessage} />}</div><SummaryPanel /></div></section><SessionHistory onMessage={showMessage} /></main><footer className="footer"><div><span className="footer-brand">Mentari Project</span><span>© 2026 · Mentari Photo Selector</span></div><span>{language === 'id' ? 'Dibuat untuk alur kerja fotografer yang lebih ringan.' : 'Made for a calmer photography workflow.'}</span></footer>{toast && <div className={`toast ${toast.kind}`} role="status"><span>{toast.kind === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}</span>{toast.message}<button onClick={() => setToast(null)} aria-label="Dismiss"><X size={14} /></button></div>}{helpOpen && <HelpModal onClose={closeHelp} />}</div>
}
