import { Sparkles } from 'lucide-react'
export function EmptyPage({ title, detail }: { title: string; detail: string }) {
  return <section className="page-wrap"><header className="page-heading"><p className="eyebrow">YOUR WORKSPACE</p><h1>{title}</h1></header><div className="empty-panel"><span className="empty-icon"><Sparkles size={19} /></span><h2>Built with intention.</h2><p>{detail}</p><span className="phase-chip">PHASE 1 · FOUNDATION</span></div></section>
}
