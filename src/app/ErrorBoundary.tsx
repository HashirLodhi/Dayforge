import { Component, type ErrorInfo, type ReactNode } from 'react'

interface BoundaryState {
  failed: boolean
}

export class ErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { failed: false }

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('DAYFORGE screen crashed.', error, info)
  }

  render() {
    if (this.state.failed) return <main className="auth-screen"><section className="auth-card"><div className="auth-brand">DAYFORGE</div><h1>That screen hit a snag.</h1><p className="auth-subtitle">Your saved data is still in your workspace. Reload to try again.</p><button className="auth-submit" onClick={() => window.location.reload()}>Reload DAYFORGE</button></section></main>
    return this.props.children
  }
}
