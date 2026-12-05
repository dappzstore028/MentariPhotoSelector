import { useMemo, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Download, FileImage, LoaderCircle, Pause, Play, RotateCcw, Trash2, Undo2, XCircle } from 'lucide-react'
import { motion } from 'framer-motion'
import { useAppStore, selectFoundFiles } from '../store/useAppStore'
import { t } from '../lib/i18n'
import { executeLocal, downloadZip, type ExecutionLogEntry } from '../lib/file-system'
import { driveClient } from '../lib/google-drive'
import { summarizeMatches } from '../lib/matcher'
import { downloadText, formatBytes } from '../lib/utils'
import type { MatchResult } from '../types'
import { Button, Card, Input, Select } from './ui'

export function StepReview({ onMessage }: { onMessage: (message: string) => void }) {
  const language = useAppStore((state) => state.language)
  const results = useAppStore((state) => state.results)
  const source = useAppStore((state) => state.source)
  const destination = useAppStore((state) => state.destination)
  const destinationHandle = useAppStore((state) => state.destinationHandle)
  const clientName = useAppStore((state) => state.clientName)
  const sessionDate = useAppStore((state) => state.sessionDate)
  const conflictMode = useAppStore((state) => state.conflictMode)
  const subfolderMode = useAppStore((state) => state.subfolderMode)
  const actionMode = useAppStore((state) => state.actionMode)
  const renamePrefix = useAppStore((state) => state.renamePrefix)
  const renameSequential = useAppStore((state) => state.renameSequential)
  const preserveStructure = useAppStore((state) => state.preserveStructure)
  const setResults = useAppStore((state) => state.setResults)
  const setClientName = useAppStore((state) => state.setClientName)
  const setSessionDate = useAppStore((state) => state.setSessionDate)
  const setConflictMode = useAppStore((state) => state.setConflictMode)
  const setSubfolderMode = useAppStore((state) => state.setSubfolderMode)
  const setActionMode = useAppStore((state) => state.setActionMode)
  const setRenamePrefix = useAppStore((state) => state.setRenamePrefix)
  const setRenameSequential = useAppStore((state) => state.setRenameSequential)
  const setExecution = useAppStore((state) => state.setExecution)
  const isExecuting = useAppStore((state) => state.isExecuting)
  const executionProgress = useAppStore((state) => state.executionProgress)
  const executionLabel = useAppStore((state) => state.executionLabel)
  const addSession = useAppStore((state) => state.addSession)
  const setStep = useAppStore((state) => state.setStep)
  const [visibleCount, setVisibleCount] = useState(80)
  const [executionLog, setExecutionLog] = useState<ExecutionLogEntry[]>([])
  const [completed, setCompleted] = useState(false)
  const [paused, setPaused] = useState(false)
  const [moveConfirmOpen, setMoveConfirmOpen] = useState(false)
  const signal = useRef({ cancelled: false, paused: false })
  const summary = summarizeMatches(results)
  const foundFiles = useMemo(() => selectFoundFiles({ results } as any), [results])

  function toggleResult(result: MatchResult) {
    setResults(results.map((item) => item.id === result.id ? { ...item, selected: !item.selected } : item))
  }

  function exportMissing(format: 'txt' | 'csv') {
    const missing = results.filter((result) => result.status === 'missing').map((result) => result.input.value)
    if (format === 'csv') downloadText(['filename,status'].concat(missing.map((name) => `"${name.replaceAll('"', '""')}",missing`)).join('\n'), 'mentari-missing.csv', 'text/csv;charset=utf-8')
    else downloadText(missing.join('\n'), 'mentari-missing.txt')
  }

  async function undoMove() {
    if (!executionLog.length) return
    let restored = 0
    for (const item of executionLog) {
      try {
        if (item.sourceParentHandle && item.destinationHandle && typeof (item.destinationHandle as any).getFile === 'function') {
          const sourceFile = await (item.destinationHandle as any).getFile()
          const restored = await (item.sourceParentHandle as any).getFileHandle(item.name, { create: true })
          const writable = await restored.createWritable()
          await writable.write(await sourceFile.arrayBuffer())
          await writable.close()
        }
        if (item.destinationHandle && typeof (item.destinationHandle as any).remove === 'function') {
          await (item.destinationHandle as any).remove()
          restored += 1
        }
      } catch {
        // A browser can revoke a directory handle after a session ends.
      }
    }
    setExecutionLog([])
    onMessage(`${restored} file dihapus dari hasil untuk membatalkan aksi.`)
  }

  async function runExecution() {
    if (!foundFiles.length) {
      onMessage(language === 'id' ? 'Tidak ada file terpilih untuk diproses.' : 'There are no selected files to process.')
      return
    }
    signal.current = { cancelled: false, paused: false }
    setPaused(false)
    setExecution(true, 0, '')
    setCompleted(false)
    try {
      if (source.kind !== destination.kind) {
        throw new Error(language === 'id' ? 'Sumber dan tujuan harus memakai provider yang sama. Untuk transfer antar-provider, unduh ZIP lalu unggah melalui provider tujuan.' : 'Source and destination must use the same provider. For cross-provider transfer, download a ZIP and upload it to the destination provider.')
      }
      let log: ExecutionLogEntry[] = []
      if (source.kind === 'drive' && destination.kind === 'drive' && destination.driveId) {
        for (let index = 0; index < foundFiles.length; index += 1) {
          while (signal.current.paused && !signal.current.cancelled) await new Promise((resolve) => setTimeout(resolve, 120))
          if (signal.current.cancelled) break
          const file = foundFiles[index]
          if (!file.driveId) continue
          if (actionMode === 'move') await driveClient.move(file.driveId, destination.driveId)
          else await driveClient.copy(file.driveId, destination.driveId, file.name)
          setExecution(true, ((index + 1) / foundFiles.length) * 100, file.name)
        }
      } else if (destinationHandle) {
        log = await executeLocal(foundFiles, destinationHandle, { action: actionMode, conflict: conflictMode, preserveStructure, subfolderMode, clientName, date: sessionDate, sequential: renameSequential, prefix: renamePrefix, signal: signal.current, onProgress: (progress, label) => setExecution(true, progress, label) })
      } else {
        if (actionMode === 'move') onMessage(language === 'id' ? 'Fallback browser hanya dapat menyiapkan salinan ZIP, sehingga aksi Pindah diubah menjadi Salin.' : 'The browser fallback can only create a ZIP copy, so Move is handled as Copy.')
        await downloadZip(foundFiles, `${clientName || 'mentari-selection'}.zip`)
        setExecution(true, 100, 'ZIP siap diunduh')
      }
      setExecutionLog(actionMode === 'move' ? log : [])
      const session = { id: crypto.randomUUID(), clientName: clientName || (language === 'id' ? 'Tanpa nama' : 'Untitled'), date: sessionDate, createdAt: new Date().toISOString(), sourceName: source.name, destinationName: destination.name, inputCount: results.length, foundCount: foundFiles.length, missingCount: summary.missing, action: actionMode, selectionText: results.map((result) => result.input.raw).join('\n'), selectedExtensions: useAppStore.getState().selectedExtensions }
      addSession(session)
      setCompleted(!signal.current.cancelled)
      if (!signal.current.cancelled) onMessage(language === 'id' ? 'Semua file terpilih selesai diproses.' : 'All selected files have been processed.')
    } catch (error) {
      onMessage((error as Error).message || 'Proses berhenti karena error.')
    } finally {
      setExecution(false, signal.current.cancelled ? 0 : 100, '')
    }
  }

  function requestExecution() {
    if (actionMode === 'move') setMoveConfirmOpen(true)
    else void runExecution()
  }

  return <div className="step-content"><div className="step-intro"><div><span className="eyebrow">04 · {t(language, 'reviewExecute')}</span><h2>{t(language, 'reviewTitle')}</h2><p>{language === 'id' ? 'Periksa status, pilih file yang ingin dikeluarkan, lalu tentukan aksi.' : 'Review each status, exclude files if needed, then choose the action.'}</p></div><div className={`result-orbit ${completed ? 'complete' : ''}`}><span>{summary.found}</span><small>/ {summary.total}</small></div></div>
    <div className="result-summary-row"><SummaryPill icon={<CheckCircle2 size={16} />} label={t(language, 'found')} value={summary.found} tone="green" /><SummaryPill icon={<XCircle size={16} />} label={t(language, 'missing')} value={summary.missing} tone="red" /><SummaryPill icon={<AlertTriangle size={16} />} label={t(language, 'duplicate')} value={summary.duplicate} tone="amber" /><SummaryPill icon={<AlertTriangle size={16} />} label={t(language, 'ambiguous')} value={summary.ambiguous} tone="purple" /></div>
    <Card className="result-card"><div className="result-toolbar"><strong>{results.length.toLocaleString()} {language === 'id' ? 'input dianalisis' : 'inputs analysed'}</strong><div className="export-buttons"><Button variant="ghost" size="sm" onClick={() => exportMissing('txt')} disabled={!summary.missing}><Download size={14} />TXT</Button><Button variant="ghost" size="sm" onClick={() => exportMissing('csv')} disabled={!summary.missing}><Download size={14} />CSV</Button></div></div><div className="result-table-wrap"><table className="result-table"><thead><tr><th>{language === 'id' ? 'Pilih' : 'Include'}</th><th>{language === 'id' ? 'Input klien' : 'Client input'}</th><th>Status</th><th>{language === 'id' ? 'File yang cocok' : 'Matched file'}</th><th>{language === 'id' ? 'Ukuran' : 'Size'}</th></tr></thead><tbody>{results.slice(0, visibleCount).map((result) => <ResultRow key={result.id} result={result} language={language} onToggle={() => toggleResult(result)} />)}</tbody></table>{results.length > visibleCount && <Button variant="soft" className="load-more" onClick={() => setVisibleCount((value) => value + 100)}>{language === 'id' ? `Tampilkan 100 berikutnya · ${results.length - visibleCount} tersisa` : `Load next 100 · ${results.length - visibleCount} remaining`}</Button>}</div></Card>
    <Card className="execution-card"><div className="execution-heading"><div><span className="eyebrow">{t(language, 'executeTitle')}</span><h3>{language === 'id' ? 'Tentukan cara hasil disimpan' : 'Choose how the result is saved'}</h3></div><div className="action-segment"><button className={actionMode === 'copy' ? 'active' : ''} onClick={() => setActionMode('copy')}><FileImage size={15} />{t(language, 'copy')}</button><button className={actionMode === 'move' ? 'active' : ''} onClick={() => setActionMode('move')}><FolderActionIcon />{t(language, 'move')}</button></div></div><div className="execution-fields"><label>{t(language, 'client')}<Input value={clientName} onChange={(event) => setClientName(event.target.value)} placeholder="Contoh: Rina & Yudha" /></label><label>{language === 'id' ? 'Tanggal sesi' : 'Session date'}<Input type="date" value={sessionDate} onChange={(event) => setSessionDate(event.target.value)} /></label><label>{t(language, 'conflict')}<Select value={conflictMode} onChange={(event) => setConflictMode(event.target.value as any)}><option value="skip">{t(language, 'skip')}</option><option value="overwrite">{t(language, 'overwrite')}</option><option value="rename">{t(language, 'rename')}</option></Select></label><label>{t(language, 'subfolder')}<Select value={subfolderMode} onChange={(event) => setSubfolderMode(event.target.value as any)}><option value="none">{t(language, 'noSubfolder')}</option><option value="client">{t(language, 'byClient')}</option><option value="date">{t(language, 'byDate')}</option><option value="type">{t(language, 'byType')}</option></Select></label><label>{language === 'id' ? 'Prefix nama (opsional)' : 'Name prefix (optional)'}<Input value={renamePrefix} onChange={(event) => setRenamePrefix(event.target.value)} placeholder="FINAL" /></label><label className="checkbox-field"><input type="checkbox" checked={renameSequential} onChange={(event) => setRenameSequential(event.target.checked)} /><span>{language === 'id' ? 'Penomoran ulang' : 'Renumber output files'}</span></label></div><div className="execution-controls"><Button variant="ghost" onClick={() => setStep(3)}>← {t(language, 'back')}</Button><div className="execution-right">{executionLog.length > 0 && <Button variant="soft" onClick={undoMove}><Undo2 size={15} />{t(language, 'undo')}</Button>}{isExecuting && <Button variant="ghost" onClick={() => { const next = !signal.current.paused; signal.current.paused = next; setPaused(next) }}>{paused ? <Play size={15} /> : <Pause size={15} />}{paused ? 'Resume' : 'Pause'}</Button>}{isExecuting && <Button variant="danger" size="sm" onClick={() => { signal.current.cancelled = true }}><Trash2 size={15} />Batal</Button>}<Button size="lg" disabled={!foundFiles.length || isExecuting} onClick={requestExecution}>{isExecuting ? <><LoaderCircle size={17} className="spin" />{Math.round(executionProgress)}%</> : <><Play size={17} />{t(language, 'execute')}</>}</Button></div></div>{isExecuting && <div className="progress-block"><div className="progress-track"><motion.span initial={{ width: 0 }} animate={{ width: `${executionProgress}%` }} /></div><div className="progress-meta"><span>{executionLabel || 'Menyiapkan…'}</span><strong>{Math.round(executionProgress)}%</strong></div></div>}</Card>
    {completed && <motion.div className="success-banner" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}><span className="success-confetti">✦</span><div><strong>{t(language, 'success')}</strong><span>{foundFiles.length} file siap di folder tujuan.</span></div><Button variant="ghost" size="sm" onClick={() => { setStep(1); onMessage('Sesi baru siap dimulai.') }}><RotateCcw size={14} />{t(language, 'start')}</Button></motion.div>}
    {moveConfirmOpen && <div className="modal-backdrop" role="presentation"><div className="modal confirm-modal" role="dialog" aria-modal="true" aria-labelledby="move-confirm-title"><div className="modal-header"><div><span className="eyebrow"><AlertTriangle size={13} />KONFIRMASI PINDAH</span><h2 id="move-confirm-title">{language === 'id' ? 'Pindahkan file terpilih?' : 'Move selected files?'}</h2></div></div><p className="confirm-copy">{language === 'id' ? `Aplikasi akan memindahkan ${foundFiles.length} file ke “${destination.name}”. File asal akan dihapus dari folder sumber jika browser mengizinkan.` : `The app will move ${foundFiles.length} files to “${destination.name}”. Original files will be removed when the browser permits it.`}</p><div className="confirm-actions"><Button variant="ghost" onClick={() => setMoveConfirmOpen(false)}>{language === 'id' ? 'Batal' : 'Cancel'}</Button><Button variant="danger" onClick={() => { setMoveConfirmOpen(false); void runExecution() }}><FolderActionIcon />{language === 'id' ? 'Ya, pindahkan file' : 'Yes, move files'}</Button></div></div></div>}
  </div>
}

function SummaryPill({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: number; tone: string }) { return <div className={`result-pill ${tone}`}><span>{icon}</span><strong>{value}</strong><small>{label}</small></div> }
function ResultRow({ result, language, onToggle }: { result: MatchResult; language: 'id' | 'en'; onToggle: () => void }) {
  const match = result.matches[0]
  const statusLabel = result.status === 'found' ? t(language, 'found') : result.status === 'missing' ? t(language, 'missing') : result.status === 'duplicate' ? t(language, 'duplicate') : t(language, 'ambiguous')
  const tone = result.status === 'found' ? 'green' : result.status === 'missing' ? 'red' : result.status === 'duplicate' ? 'amber' : 'purple'
  return <tr className={result.selected ? '' : 'excluded'}><td><input type="checkbox" checked={result.selected} onChange={onToggle} aria-label={`Include ${result.input.value}`} /></td><td><strong className="input-name">{result.input.value}</strong>{result.note && <small className="result-note">{result.note}</small>}</td><td><span className={`status-badge ${tone}`}>{result.status === 'found' && <CheckCircle2 size={13} />}{result.status === 'missing' && <XCircle size={13} />}{result.status !== 'found' && result.status !== 'missing' && <AlertTriangle size={13} />}{statusLabel}</span></td><td>{match ? <span className="matched-name">{match.thumbUrl ? <img src={match.thumbUrl} alt="" /> : <span className="raw-thumb"><FileImage size={14} /></span>}<span>{match.name}{result.matches.length > 1 && <small>+{result.matches.length - 1} lainnya</small>}</span></span> : <span className="muted">—</span>}</td><td>{match ? formatBytes(match.size) : '—'}</td></tr>
}

function FolderActionIcon() { return <span className="folder-action-icon">↗</span> }
