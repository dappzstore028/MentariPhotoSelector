import { useState } from 'react'
import { BookOpen, ChevronDown, X } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { t } from '../lib/i18n'
import { Button } from './ui'

export function HelpModal({ onClose }: { onClose: () => void }) {
  const language = useAppStore((state) => state.language)
  const [open, setOpen] = useState<number | null>(0)
  const faqs = language === 'id' ? [
    ['Apakah foto saya diunggah?', 'Tidak pada mode lokal. Browser membaca folder yang Anda pilih dan memprosesnya di perangkat. Google Drive hanya digunakan saat Anda memilih integrasi Drive.'],
    ['Browser apa yang paling cocok?', 'Chrome atau Edge versi terbaru mendukung File System Access API untuk salin dan pindah langsung. Firefox dan Safari tetap bisa dipakai dengan fallback file input dan ZIP.'],
    ['Bagaimana dengan file RAW?', 'Pencocokan menggunakan nama file. Preview langsung tersedia untuk JPEG dan PNG. Preview embedded RAW dapat ditambahkan menggunakan decoder WASM di deployment lanjutan.'],
    ['Apa yang terjadi jika nama file sama?', 'Pilih Lewati, Timpa, atau Ganti nama otomatis. Untuk Pindah, aplikasi mencatat log sehingga aksi dapat dibatalkan selama handle folder masih tersedia.'],
  ] : [
    ['Are my photos uploaded?', 'Not in local mode. Your browser reads the selected folder and processes it on your device. Google Drive is used only when you choose the Drive integration.'],
    ['Which browser works best?', 'The latest Chrome or Edge supports the File System Access API for direct copy and move. Firefox and Safari use the file input and ZIP fallback.'],
    ['What about RAW files?', 'Matching uses the file name. JPEG and PNG have instant previews. Embedded RAW previews can be added with a WASM decoder in a later deployment.'],
    ['What happens when a file name exists?', 'Choose Skip, Overwrite, or Auto rename. For Move, the app keeps a log so the action can be undone while folder handles remain available.'],
  ]
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><div className="modal help-modal" role="dialog" aria-modal="true" aria-labelledby="help-title"><div className="modal-header"><div><span className="eyebrow"><BookOpen size={13} />MENTARI GUIDE</span><h2 id="help-title">{t(language, 'help')}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button></div><div className="tour-strip">{(language === 'id' ? ['Pilih folder', 'Atur tipe', 'Tempel daftar', 'Review'] : ['Choose folders', 'Set types', 'Paste list', 'Review']).map((label, index) => <div key={label}><span>{index + 1}</span><strong>{label}</strong></div>)}</div><div className="faq-list">{faqs.map(([question, answer], index) => <div className={`faq-item ${open === index ? 'open' : ''}`} key={question}><button onClick={() => setOpen(open === index ? null : index)}><span>{question}</span><ChevronDown size={17} /></button>{open === index && <p>{answer}</p>}</div>)}</div><Button variant="secondary" onClick={onClose}>{language === 'id' ? 'Kembali ke workspace' : 'Back to workspace'}</Button></div></div>
}
