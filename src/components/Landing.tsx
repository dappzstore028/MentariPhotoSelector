import { ArrowRight, CheckCircle2, FolderSearch, Gauge, LockKeyhole, Sparkles } from 'lucide-react'
import { motion } from 'framer-motion'
import { useAppStore } from '../store/useAppStore'
import { t } from '../lib/i18n'
import { Button } from './ui'

export function Landing({ onStart }: { onStart: () => void }) {
  const language = useAppStore((state) => state.language)
  const features = language === 'id' ? [
    ['Pencocokan pintar', 'Nomor urut, ekstensi, digit belakang, dan typo ringan ditangani otomatis.'],
    ['Preview sebelum aksi', 'Periksa setiap hasil, keluarkan file, lalu eksekusi dengan percaya diri.'],
    ['Tetap privat', 'Mode lokal berjalan di perangkat Anda tanpa upload ke server.'],
  ] : [
    ['Smart matching', 'Sequence numbers, extensions, trailing digits, and light typos are handled automatically.'],
    ['Preview before action', 'Review every result, exclude files, then execute with confidence.'],
    ['Private by default', 'Local mode runs on your device without uploading to a server.'],
  ]
  return <>
    <section className="hero" id="top">
      <div className="hero-copy">
        <span className="eyebrow"><Sparkles size={14} />{t(language, 'badge')}</span>
        <h1>{t(language, 'heroTitle').split('\n').map((line) => <span key={line}>{line}</span>)}</h1>
        <p>{t(language, 'heroDescription')}</p>
        <div className="hero-actions"><Button size="lg" onClick={onStart}>{t(language, 'start')}<ArrowRight size={18} /></Button><span className="hero-note"><LockKeyhole size={14} />{t(language, 'privacy')}</span></div>
      </div>
      <motion.div className="hero-art" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .65 }} aria-label="Photo selection preview illustration">
        <div className="sun-disc" /><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
        <div className="hero-camera"><div className="camera-top" /><div className="camera-body"><div className="camera-lens"><span /></div><div className="camera-line" /><div className="camera-dot" /></div></div>
        <div className="floating-card card-found"><CheckCircle2 size={16} /><span><strong>142</strong> found</span></div>
        <div className="floating-card card-match"><FolderSearch size={16} /><span>Matching<br /><strong>complete</strong></span></div>
        <div className="hero-grain" />
      </motion.div>
    </section>
    <section className="process-section" id="how-it-works">
      <div className="section-heading"><span className="eyebrow">{language === 'id' ? 'EMPAT LANGKAH' : 'FOUR STEPS'}</span><h2>{language === 'id' ? 'Dari daftar klien ke folder rapi.' : 'From client list to an organised folder.'}</h2></div>
      <div className="process-grid">{(language === 'id' ? [
        ['01', 'Pilih sumber', 'Hubungkan folder foto dan folder tujuan lokal atau Google Drive.'],
        ['02', 'Atur tipe file', 'Gunakan chip RAW, JPEG, HEIC, dan PNG sesuai kebutuhan.'],
        ['03', 'Tempel daftar', 'Sistem menormalkan nomor urut, ekstensi, dan digit belakang.'],
        ['04', 'Review & jalankan', 'Periksa status setiap file lalu salin atau pindahkan dengan aman.'],
      ] : [
        ['01', 'Choose a source', 'Connect a photo folder and destination locally or in Google Drive.'],
        ['02', 'Set file types', 'Use RAW, JPEG, HEIC, and PNG chips for the workflow you need.'],
        ['03', 'Paste the list', 'The system normalises sequence numbers, extensions, and trailing digits.'],
        ['04', 'Review & run', 'Review every status, then copy or move with confidence.'],
      ]).map(([number, title, description]) => <div className="process-card" key={number}><span>{number}</span><h3>{title}</h3><p>{description}</p></div>)}</div>
    </section>
    <section className="feature-section"><div className="feature-grid">{features.map(([title, description], index) => <motion.div className="feature-card" key={title} whileHover={{ y: -4 }}><div className="feature-icon">{index === 0 ? <Gauge size={19} /> : index === 1 ? <CheckCircle2 size={19} /> : <LockKeyhole size={19} />}</div><h3>{title}</h3><p>{description}</p></motion.div>)}</div></section>
  </>
}
