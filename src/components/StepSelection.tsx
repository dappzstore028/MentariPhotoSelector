import { useEffect, useRef, useState } from 'react'
import { ClipboardPaste, FileInput, FolderOpen, List, LoaderCircle, Sparkles, WandSparkles } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { t } from '../lib/i18n'
import { filterFiles, fileListToItems, scanDirectory, supportsDirectoryPicker } from '../lib/file-system'
import { matchFiles } from '../lib/matcher'
import { parseSelectionList } from '../lib/parser'
import type { FileItem } from '../types'
import { Button, Card, Textarea, Toggle } from './ui'

export function StepSelection({ onMessage }: { onMessage: (message: string) => void }) {
  const language = useAppStore((state) => state.language)
  const sourceFiles = useAppStore((state) => state.sourceFiles)
  const selectedExtensions = useAppStore((state) => state.selectedExtensions)
  const inputMode = useAppStore((state) => state.inputMode)
  const selectionText = useAppStore((state) => state.selectionText)
  const selectionTokens = useAppStore((state) => state.selectionTokens)
  const fuzzy = useAppStore((state) => state.fuzzy)
  const fuzzyThreshold = useAppStore((state) => state.fuzzyThreshold)
  const setInputMode = useAppStore((state) => state.setInputMode)
  const setSelectionText = useAppStore((state) => state.setSelectionText)
  const setSelectionTokens = useAppStore((state) => state.setSelectionTokens)
  const setFuzzy = useAppStore((state) => state.setFuzzy)
  const setResults = useAppStore((state) => state.setResults)
  const setStep = useAppStore((state) => state.setStep)
  const [matching, setMatching] = useState(false)
  const [jpegFiles, setJpegFiles] = useState<FileItem[]>([])
  const importRef = useRef<HTMLInputElement>(null)
  const folderRef = useRef<HTMLInputElement>(null)

  useEffect(() => setSelectionTokens(parseSelectionList(selectionText)), [selectionText, setSelectionTokens])

  async function readClipboard() {
    try {
      const text = await navigator.clipboard.readText()
      setSelectionText(text)
      onMessage(language === 'id' ? 'Daftar ditempel dari clipboard.' : 'List pasted from clipboard.')
    } catch {
      onMessage(language === 'id' ? 'Clipboard belum memberi izin. Gunakan Ctrl/Cmd + V di textarea.' : 'Clipboard permission is unavailable. Use Ctrl/Cmd + V in the textarea.')
    }
  }

  async function importList(file?: File) {
    if (!file) return
    setSelectionText(await file.text())
    onMessage(`${file.name} berhasil diimpor.`)
  }

  async function chooseJpegFolder() {
    try {
      if (supportsDirectoryPicker()) {
        const handle = await (window as any).showDirectoryPicker({ mode: 'read' })
        const files = await scanDirectory(handle, { recursive: true, extensions: ['.jpg', '.jpeg'] })
        setJpegFiles(files)
        setSelectionText(files.map((file) => file.baseName).join('\n'))
        onMessage(`${files.length} JPEG dipakai sebagai daftar pilihan.`)
      } else folderRef.current?.click()
    } catch (error) {
      if ((error as Error).name !== 'AbortError') onMessage((error as Error).message)
    }
  }

  function onFolderFiles(fileList: FileList) {
    const files = fileListToItems(fileList).filter((file) => file.extension === '.jpg' || file.extension === '.jpeg')
    setJpegFiles(files)
    setSelectionText(files.map((file) => file.baseName).join('\n'))
    onMessage(`${files.length} JPEG dipakai sebagai daftar pilihan.`)
  }

  async function runMatching() {
    if (!selectionTokens.length) {
      onMessage(language === 'id' ? 'Tambahkan minimal satu nama file terlebih dahulu.' : 'Add at least one file name first.')
      return
    }
    setMatching(true)
    const candidates = inputMode === 'jpeg-folder'
      ? sourceFiles.filter((file) => file.kind === 'raw')
      : filterFiles(sourceFiles, selectedExtensions)
    const matchableFiles = candidates
    const workerFiles = matchableFiles.map(({ handle: _handle, ...file }) => file)
    try {
      const worker = new Worker(new URL('../workers/matcher.worker.ts', import.meta.url), { type: 'module' })
      const result = await new Promise<any[]>((resolve, reject) => {
        worker.onmessage = (event) => resolve(event.data)
        worker.onerror = () => reject(new Error('Worker pencocokan gagal'))
        worker.postMessage({ tokens: selectionTokens, files: workerFiles, fuzzy, fuzzyThreshold })
      })
      worker.terminate()
      const sourceById = new Map(matchableFiles.map((file) => [file.id, file]))
      setResults(result.map((item) => ({ ...item, matches: item.matches.map((match: FileItem) => sourceById.get(match.id) ?? match) })))
    } catch {
      setResults(matchFiles(selectionTokens, matchableFiles, { fuzzy, fuzzyThreshold }))
    } finally {
      setMatching(false)
    }
    setStep(4)
  }

  return <div className="step-content"><div className="step-intro"><div><span className="eyebrow">03 · {t(language, 'selectionList')}</span><h2>{t(language, 'inputTitle')}</h2><p>{language === 'id' ? 'Satu baris, koma, titik koma, atau spasi bisa dipakai sebagai pemisah.' : 'Use one item per line, commas, semicolons, or spaces as separators.'}</p></div><div className="step-illustration list-illustration"><List size={28} /><Sparkles size={17} /></div></div>
    <div className="mode-tabs"><button className={inputMode === 'text' ? 'active' : ''} onClick={() => setInputMode('text')}><List size={16} />{t(language, 'textList')}</button><button className={inputMode === 'jpeg-folder' ? 'active' : ''} onClick={() => setInputMode('jpeg-folder')}><FolderOpen size={16} />{t(language, 'jpegFolder')}</button></div>
    {inputMode === 'text' ? <Card className="input-card"><Textarea value={selectionText} onChange={(event) => setSelectionText(event.target.value)} placeholder={language === 'id' ? 'Contoh:\n1. RYN08986\nRYN09012.JPG\n8986, 9012' : 'Example:\n1. RYN08986\nRYN09012.JPG\n8986, 9012'} aria-label={t(language, 'selectionList')} /><div className="input-toolbar"><div className="input-actions"><Button variant="soft" size="sm" onClick={readClipboard}><ClipboardPaste size={14} />{t(language, 'paste')}</Button><Button variant="soft" size="sm" onClick={() => importRef.current?.click()}><FileInput size={14} />{t(language, 'import')}</Button><input ref={importRef} className="sr-only" type="file" accept=".txt,.csv,text/plain,text/csv" onChange={(event) => importList(event.target.files?.[0])} /></div><span className="char-count">{selectionText.length} karakter</span></div></Card> : <Card className="jpeg-mode-card"><div className="jpeg-mode-icon"><FolderOpen size={26} /></div><h3>{language === 'id' ? 'Gunakan folder JPEG terpilih' : 'Use a folder of selected JPEGs'}</h3><p>{language === 'id' ? 'Mentari akan mengambil nama dasar JPEG lalu mencari pasangan RAW di folder asal.' : 'Mentari will read JPEG base names and find matching RAW files in the source folder.'}</p><Button onClick={chooseJpegFolder}><FolderOpen size={16} />{language === 'id' ? 'Pilih folder JPEG' : 'Choose JPEG folder'}</Button>{jpegFiles.length > 0 && <span className="soft-hint">{jpegFiles.length} JPEG siap digunakan</span>}<input ref={folderRef} className="sr-only" type="file" multiple webkitdirectory="true" onChange={(event) => event.target.files && onFolderFiles(event.target.files)} /></Card>}
    <div className="parsed-panel"><div className="parsed-heading"><span>{language === 'id' ? 'Token terdeteksi' : 'Detected tokens'} <strong>{selectionTokens.length}</strong></span><span className="parsed-tip"><WandSparkles size={14} />{language === 'id' ? 'Ekstensi & nomor urut dinormalisasi otomatis' : 'Extensions & sequence numbers are normalised automatically'}</span></div>{selectionTokens.length ? <div className="token-cloud">{selectionTokens.slice(0, 120).map((token) => <span className="token-chip" key={`${token.index}-${token.normalized}`}>{token.value}{token.numericSuffix && <small>#{token.numericSuffix}</small>}</span>)}{selectionTokens.length > 120 && <span className="token-more">+{selectionTokens.length - 120}</span>}</div> : <span className="soft-hint">{language === 'id' ? 'Belum ada input' : 'No input yet'}</span>}</div>
    <Card className="fuzzy-card"><Toggle checked={fuzzy} onChange={setFuzzy} label={t(language, 'fuzzy')} description={language === 'id' ? 'Tampilkan saran jika typo berjarak maksimal 2 karakter.' : 'Suggest a file when a typo is within 2 characters.'} />{fuzzy && <label className="threshold-label">Batas typo <input type="number" min={1} max={4} value={fuzzyThreshold} readOnly /></label>}</Card>
    <div className="step-footer"><Button variant="ghost" onClick={() => setStep(2)}>← {t(language, 'back')}</Button><Button size="lg" disabled={!selectionTokens.length || matching} onClick={runMatching}>{matching ? <><LoaderCircle size={17} className="spin" />Memproses…</> : <><WandSparkles size={17} />{t(language, 'runMatch')}</>}</Button></div>
  </div>
}
