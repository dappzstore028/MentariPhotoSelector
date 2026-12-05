import { Check } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { t } from '../lib/i18n'

const steps = [
  { id: 1 as const, key: 'sourceDestination' as const },
  { id: 2 as const, key: 'fileTypes' as const },
  { id: 3 as const, key: 'selectionList' as const },
  { id: 4 as const, key: 'reviewExecute' as const },
]

export function Stepper() {
  const language = useAppStore((state) => state.language)
  const current = useAppStore((state) => state.step)
  const setStep = useAppStore((state) => state.setStep)
  return <div className="stepper" aria-label="Workflow steps">{steps.map((step, index) => <div className={`stepper-item ${current === step.id ? 'current' : ''} ${current > step.id ? 'done' : ''}`} key={step.id}>
    <button onClick={() => current > step.id && setStep(step.id)} disabled={current <= step.id} aria-current={current === step.id ? 'step' : undefined}><span className="step-number">{current > step.id ? <Check size={14} /> : step.id}</span><span className="step-label">{t(language, step.key)}</span></button>{index < steps.length - 1 && <span className="step-line" />}
  </div>)}</div>
}
