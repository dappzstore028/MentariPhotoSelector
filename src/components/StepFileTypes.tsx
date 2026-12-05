import { Check, RotateCcw } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { t } from '../lib/i18n'
import { ALL_EXTENSIONS, EXTENSION_GROUPS } from '../types'
import { Button, Card } from './ui'

export function StepFileTypes() {
  const language = useAppStore((state) => state.language)
  const selected = useAppStore((state) => state.selectedExtensions)
  const setSelected = useAppStore((state) => state.setSelectedExtensions)
  const setStep = useAppStore((state) => state.setStep)
  const allSelected = selected.length === ALL_EXTENSIONS.length
  const toggle = (extensions: readonly string[]) => setSelected(selected.some((item) => extensions.includes(item)) ? selected.filter((item) => !extensions.includes(item)) : [...new Set([...selected, ...extensions])])
  return <div className="step-content"><div className="step-intro"><div><span className="eyebrow">02 · {t(language, 'fileTypes')}</span><h2>{t(language, 'typesTitle')}</h2><p>{language === 'id' ? 'Filter ini mengurangi noise saat pencocokan dan tetap bisa diubah kapan saja.' : 'This filter reduces noise during matching and can be changed at any time.'}</p></div><div className="step-illustration type-illustration"><span>RAW</span><span>JPG</span></div></div>
    <Card className="types-card"><div className="types-toolbar"><span className="selected-count">{selected.length} / {ALL_EXTENSIONS.length} tipe aktif</span><div><Button variant="ghost" size="sm" onClick={() => setSelected(allSelected ? [] : [...ALL_EXTENSIONS])}>{allSelected ? <RotateCcw size={14} /> : <Check size={14} />}{allSelected ? t(language, 'none') : t(language, 'all')}</Button></div></div><div className="chip-grid">{EXTENSION_GROUPS.map((group) => { const active = group.extensions.every((extension) => selected.includes(extension)); return <button className={`type-chip ${active ? 'active' : ''}`} key={group.key} onClick={() => toggle(group.extensions)} aria-pressed={active}><span className="chip-check">{active && <Check size={13} />}</span><span><strong>{group.label}</strong><small>{group.extensions.join(' · ')}</small></span></button> })}</div><div className="preset-row"><span>{t(language, 'presets')}</span><Button variant="soft" size="sm" onClick={() => setSelected(['.arw', '.jpg', '.jpeg'])}>{t(language, 'sonyJpeg')}</Button><Button variant="soft" size="sm" onClick={() => setSelected([...ALL_EXTENSIONS])}>{t(language, 'allPhotos')}</Button></div></Card>
    <div className="step-footer"><Button variant="ghost" onClick={() => setStep(1)}>← {t(language, 'back')}</Button><Button size="lg" disabled={!selected.length} onClick={() => setStep(3)}>{t(language, 'next')}<span aria-hidden="true">→</span></Button></div>
  </div>
}
