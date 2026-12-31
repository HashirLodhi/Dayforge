import { Check, CircleAlert, X } from 'lucide-react'
import { useEffect } from 'react'

export function Toast({ message, kind = 'success', onClose }: { message: string; kind?: 'success' | 'error'; onClose(): void }) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, 3500)
    return () => window.clearTimeout(timer)
  }, [message, onClose])
  return <div className={`toast ${kind}`} role={kind === 'error' ? 'alert' : 'status'}><span>{kind === 'error' ? <CircleAlert size={16} /> : <Check size={16} />}</span><p>{message}</p><button onClick={onClose} aria-label="Dismiss notification"><X size={14} /></button></div>
}
