import { X } from 'lucide-react'
import type { FormEvent, ReactNode } from 'react'

export function Modal({ title, onClose, children, onSubmit, submitLabel = 'Save' }: { title: string; onClose(): void; children: ReactNode; onSubmit?(event: FormEvent<HTMLFormElement>): void; submitLabel?: string }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header><h2 id="modal-title">{title}</h2><button type="button" onClick={onClose} aria-label="Close dialog"><X size={17} /></button></header>{onSubmit ? <form onSubmit={onSubmit}>{children}<footer><button type="button" className="button-secondary" onClick={onClose}>Cancel</button><button className="button-primary" type="submit">{submitLabel}</button></footer></form> : children}</section></div>
}
