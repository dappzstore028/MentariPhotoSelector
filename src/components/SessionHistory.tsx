import { useRef } from 'react'
import { Copy, Download, History, Upload } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { t } from '../lib/i18n'
import { downloadText, formatDate } from '../lib/utils'
import { Button, Card } from './ui'

export function SessionHistory({ onMessage }: { onMessage: (message: string) => void }) {
  const language = useAppStore((state) => state.language)
  const sessions = useAppStore((state) => state.sessions)
  const setClientName = useAppStore((state) => state.setClientName)
  const setSessionDate = useAppStore((state) => state.setSessionDate)
  const setSelectionText = useAppStore((state) => state.setSelectionText)
  const setSelectedExtensions = useAppStore((state) => state.setSelectedExtensions)
  const importToStore = useAppStore((state) => state.importSessions)
  const inputRef = useRef<HTMLInputElement>(null)
  function exportSessions() { downloadText(JSON.stringify(sessions, null, 2), 'mentari-sessions.json', 'application/json;charset=utf-8') }
  async function importSessions(file?: File) {
    if (!file) return
    try {
      const imported = JSON.parse(await file.text())
      if (!Array.isArray(imported)) throw new Error('Format JSON tidak dikenali.')
      importToStore(imported)
      onMessage(language === 'id' ? `${imported.length} sesi siap diimpor pada browser ini.` : `${imported.length} sessions are ready to import in this browser.`)
    } catch (error) { onMessage((error as Error).message) }
  }
  return <section className="history-section"><div className="history-heading"><div><span className="eyebrow"><History size={13} />{language === 'id' ? 'RIWAYAT WORKFLOW' : 'WORKFLOW HISTORY'}</span><h2>{language === 'id' ? 'Sesi yang pernah dikerjakan' : 'Previous sessions'}</h2></div><div className="history-actions"><Button variant="ghost" size="sm" onClick={exportSessions}><Download size={14} />JSON</Button><Button variant="ghost" size="sm" onClick={() => inputRef.current?.click()}><Upload size={14} />Import</Button><input ref={inputRef} className="sr-only" type="file" accept="application/json,.json" onChange={(event) => importSessions(event.target.files?.[0])} /></div></div>{sessions.length ? <div className="history-list">{sessions.slice(0, 6).map((session) => <Card className="history-card" key={session.id}><div><strong>{session.clientName}</strong><span>{formatDate(session.createdAt, language)} · {session.sourceName} → {session.destinationName}</span></div><div className="history-stats"><span>{session.foundCount} found</span><Button variant="soft" size="sm" onClick={() => { setClientName(session.clientName); setSessionDate(session.date); if (session.selectionText) setSelectionText(session.selectionText); if (session.selectedExtensions) setSelectedExtensions(session.selectedExtensions); onMessage(language === 'id' ? 'Detail sesi dimuat sebagai dasar sesi baru.' : 'Session details loaded as a base for a new session.') }}><Copy size={14} />{language === 'id' ? 'Duplikasi' : 'Duplicate'}</Button></div></Card>)}</div> : <Card className="history-empty"><History size={19} /><span>{t(language, 'noSession')}</span></Card>}</section>
}
