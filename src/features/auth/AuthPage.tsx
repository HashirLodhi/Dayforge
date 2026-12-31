import { useState, type FormEvent } from 'react'
import { ArrowRight, Flame, ShieldCheck, Sparkles, Zap } from 'lucide-react'
import { useAuth } from '../../app/AuthContext'
import { useAsyncAction } from '../../hooks/useAsyncAction'

export function AuthPage() {
  const { signIn, signUp, resetPassword } = useAuth()
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const action = useAsyncAction()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    await action.run(async () => {
      if (mode === 'login') await signIn(email, password)
      if (mode === 'signup') {
        await signUp(name, email, password)
        setMessage('Account created. If email confirmation is enabled, check your inbox to finish signing in.')
      }
      if (mode === 'forgot') {
        await resetPassword(email)
        setMessage('Password reset instructions are on their way, if that email is registered.')
      }
    })
  }

  return <main className="auth-screen"><section className="auth-card"><div className="auth-brand"><span><Zap size={18} fill="currentColor" /></span> DAYFORGE</div><p className="eyebrow">YOUR PERSONAL FORGE</p><h1>{mode === 'signup' ? 'Make space for your next chapter.' : mode === 'forgot' ? 'Get back in the forge.' : 'Build the days that build you.'}</h1><p className="auth-subtitle">{mode === 'signup' ? 'A few details and you’re on your way.' : mode === 'forgot' ? 'We’ll send you a secure reset link.' : 'A calmer way to turn intentions into momentum.'}</p><form onSubmit={submit}>{mode === 'signup' && <label className="form-field">Your name<input required autoComplete="name" maxLength={60} value={name} onChange={event => setName(event.target.value)} placeholder="Name" /></label>}<label className="form-field">Email address<input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" /></label>{mode !== 'forgot' && <label className="form-field">Password<input required type="password" minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={event => setPassword(event.target.value)} placeholder="At least 8 characters" /></label>}{mode === 'login' && <button className="forgot-link" type="button" onClick={() => { setMode('forgot'); action.setError('') }}>Forgot password?</button>}{action.error && <p className="form-error" role="alert">{action.error}</p>}{message && <p className="form-success" role="status">{message}</p>}<button className="auth-submit" disabled={action.busy}>{action.busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Sign in'} <ArrowRight size={15} /></button></form><div className="auth-switch">{mode === 'login' ? <>New to DAYFORGE? <button onClick={() => { setMode('signup'); setMessage('') }}>Create an account</button></> : <><button onClick={() => { setMode('login'); setMessage(''); action.setError('') }}>Back to sign in</button>{mode === 'forgot' && <span> or <button onClick={() => setMode('signup')}>create an account</button></span>}</>}</div><div className="auth-trust"><span><ShieldCheck size={14} /> Private by design</span><span><Sparkles size={14} /> One day at a time</span><span><Flame size={14} /> Your pace, your forge</span></div></section></main>
}
