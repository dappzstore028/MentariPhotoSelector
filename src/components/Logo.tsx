import { Aperture } from 'lucide-react'

export function Logo({ compact = false }: { compact?: boolean }) {
  return <div className="brand-lockup">
    <span className="brand-mark" aria-hidden="true"><span className="brand-sun" /><Aperture size={22} strokeWidth={2.2} /></span>
    {!compact && <span className="brand-name"><strong>Mentari</strong><small>Project</small></span>}
  </div>
}
