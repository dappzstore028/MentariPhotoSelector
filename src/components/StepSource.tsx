import { useRef, useState } from 'react'
import { Cloud, FolderOpen, FolderSync, HardDrive, UploadCloud } from 'lucide-react'
import { motion } from 'framer-motion'
import { useAppStore } from '../store/useAppStore'
import { t } from '../lib/i18n'
import { driveClient } from '../lib/google-drive'
import { fileListToItems, scanDirectory, supportsDirectoryPicker } from '../lib/file-system'
import { ALL_EXTENSIONS } from '../types'
import { Button, Card, Toggle } from './ui'

export function StepSource({ onMessage }: { onMessage: (message: string) => void }) {
  const language = useAppStore((state) => state.language)
  const source = useAppStore((state) => state.source)
  const destination = useAppStore((state) => state.destination)
  const sourceFiles = useAppStore((state) => state.sourceFiles)
  const scanSubfolders = useAppStore((state) => state.scanSubfolders)
  const preserveStructure = useAppStore((state) => state.preserveStructure)
  const setSource = useAppStore((state) => state.setSource)
  const setDestination = useAppStore((state) => state.setDestination)
  const setScanSubfolders = useAppStore((state) => state.setScanSubfolders)
  const setPreserveStructure = useAppStore((state) => state.setPreserveStructure)
  const setStep = useAppStore((state) => state.setStep)
  const inputRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState<'source' | 'destination' | 'drive-source' | 'drive-destination' | null>(null)
  const [dragging, setDragging] = useState(false)

  async function chooseLocal(kind: 'source' | 'destination') {
    setLoading(kind)
    try {
      if (!supportsDirectoryPicker()) {
        if (kind === 'source') inputRef.current?.click()
        else setDestination({ kind: 'local', name: language === 'id' ? 'Download browser (fallback)' : 'Browser download (fallback)', fileCount: 0 })
        return
      }
      const handle = await (window as any).showDirectoryPicker({ mode: kind === 'source' ? 'read' : 'readwrite' })
      if (kind === 'source') {
        const files = await scanDirectory(handle, { recursive: scanSubfolders, extensions: ALL_EXTENSIONS })
        setSource({ kind: 'local', name: handle.name, path: handle.name, fileCount: files.length }, files, handle)
        onMessage(`${files.length.toLocaleString()} file ditemukan di ${handle.name}.`)
      } else {
        setDestination({ kind: 'local', name: handle.name, path: handle.name, fileCount: 0 }, handle)
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') onMessage((error as Error).message || 'Akses folder ditolak.')
    } finally {
      setLoading(null)
    }
  }

  async function chooseDrive(kind: 'source' | 'destination') {
    setLoading(kind === 'source' ? 'drive-source' : 'drive-destination')
    try {
      const folder = await driveClient.pickFolder()
      if (kind === 'source') {
        const files = await driveClient.listFiles(folder.id!, scanSubfolders)
        setSource({ kind: 'drive', name: folder.name, path: `Google Drive / ${folder.name}`, fileCount: files.length, driveId: folder.id }, files)
        onMessage(`${files.length.toLocaleString()} file Drive ditemukan.`)
      } else {
        setDestination({ kind: 'drive', name: folder.name, path: `Google Drive / ${folder.name}`, fileCount: 0, driveId: folder.id })
      }
    } catch (error) {
      onMessage((error as Error).message || 'Google Drive belum siap.')
    } finally {
      setLoading(null)
    }
  }

  function handleFiles(files: FileList | File[]) {
    const items = fileListToItems(files)
    setSource({ kind: 'local', name: items[0]?.relativePath.split('/')[0] || 'Folder lokal', path: items[0]?.relativePath.split('/')[0], fileCount: items.length }, items)
    onMessage(`${items.length.toLocaleString()} file dimuat. Mode fallback aktif.`)
  }

  return <div className="step-content">
    <div className="step-intro"><div><span className="eyebrow">01 · {t(language, 'sourceDestination')}</span><h2>{language === 'id' ? 'Hubungkan dua folder dalam satu alur.' : 'Connect both folders in one flow.'}</h2><p>{language === 'id' ? 'Pilih folder foto yang berisi ribuan file dan folder keluaran untuk hasil pilihan klien.' : 'Choose the photo folder with your originals and the output folder for the client selection.'}</p></div><div className="step-illustration"><FolderSync size={32} /></div></div>
    <div className="folder-grid">
      <FolderCard title={t(language, 'source')} description={language === 'id' ? 'Folder foto RAW/JPEG setelah photoshoot' : 'RAW/JPEG folder after the photoshoot'} meta={source} loading={loading === 'source' || loading === 'drive-source'} onLocal={() => chooseLocal('source')} onDrive={() => chooseDrive('source')} buttonText={t(language, 'chooseFolder')} />
      <FolderCard title={t(language, 'destination')} description={language === 'id' ? 'Tempat hasil pilihan akan disimpan' : 'Where the selected files will be saved'} meta={destination} loading={loading === 'destination' || loading === 'drive-destination'} onLocal={() => chooseLocal('destination')} onDrive={() => chooseDrive('destination')} buttonText={t(language, 'chooseFolder')} destination />
    </div>
    <div className={`drop-zone ${dragging ? 'dragging' : ''}`} onDragOver={(event) => { event.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); if (event.dataTransfer.files.length) handleFiles(event.dataTransfer.files) }}><div className="drop-icon"><UploadCloud size={22} /></div><strong>{t(language, 'dragHint')}</strong><span>{language === 'id' ? 'Fallback browser menerima folder melalui input file.' : 'The browser fallback accepts folders through the file input.'}</span><Button variant="soft" size="sm" onClick={() => inputRef.current?.click()}><UploadCloud size={15} />{language === 'id' ? 'Pilih folder fallback' : 'Choose fallback folder'}</Button><input ref={inputRef} className="sr-only" type="file" multiple webkitdirectory="true" onChange={(event) => event.target.files && handleFiles(event.target.files)} /></div>
    <div className="toggle-card"><Toggle checked={scanSubfolders} onChange={setScanSubfolders} label={t(language, 'scanSubfolders')} description={language === 'id' ? 'Cari file secara rekursif sampai folder terdalam.' : 'Search recursively through nested folders.'} /><Toggle checked={preserveStructure} onChange={setPreserveStructure} label={t(language, 'preserveStructure')} description={language === 'id' ? 'Struktur folder asal diikuti pada hasil.' : 'Mirror the source folder structure in the output.'} /></div>
    <div className="step-footer"><span className="soft-hint"><HardDrive size={15} />{sourceFiles.length ? `${sourceFiles.length.toLocaleString()} file siap dipindai` : 'Belum ada file sumber'}</span><Button size="lg" disabled={!source.name || !destination.name} onClick={() => setStep(2)}>{t(language, 'next')}<span aria-hidden="true">→</span></Button></div>
  </div>
}

function FolderCard({ title, description, meta, loading, onLocal, onDrive, buttonText, destination }: { title: string; description: string; meta: { kind: 'local' | 'drive' | null; name: string; fileCount: number }; loading: boolean; onLocal: () => void; onDrive: () => void; buttonText: string; destination?: boolean }) {
  return <motion.div className={`folder-card ${meta.name ? 'selected' : ''}`} whileHover={{ y: -2 }}><div className={`folder-card-icon ${destination ? 'destination' : ''}`}>{meta.kind === 'drive' ? <Cloud size={23} /> : <FolderOpen size={23} />}</div><div className="folder-card-copy"><span className="folder-card-label">{title}</span><h3>{meta.name || 'Belum dipilih'}</h3><p>{meta.name ? `${meta.fileCount ? `${meta.fileCount.toLocaleString()} file · ` : ''}${meta.kind === 'drive' ? 'Google Drive' : 'Folder lokal'}` : description}</p></div><div className="folder-card-actions"><Button variant="secondary" size="sm" onClick={onLocal} disabled={loading}><FolderOpen size={14} />{buttonText}</Button><Button variant="ghost" size="sm" onClick={onDrive} disabled={loading}><Cloud size={14} />Drive</Button></div></motion.div>
}
