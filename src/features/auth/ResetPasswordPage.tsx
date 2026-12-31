import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAsyncAction } from '../../hooks/useAsyncAction'

export function ResetPasswordPage() {
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const action = useAsyncAction()
  const navigate = useNavigate()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await action.run(async () => {
      if (!supabase) throw new Error('Supabase is not configured.')
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      setMessage('Your password has been updated.')
      window.setTimeout(() => navigate('/', { replace: true }), 1200)
    })
  }
  return <main className="auth-screen"><section className="auth-card"><div className="auth-brand">DAYFORGE</div><p className="eyebrow">ACCOUNT SECURITY</p><h1>Set a new password.</h1><form onSubmit={submit}><label className="form-field">New password<input autoFocus type="password" minLength={8} required value={password} onChange={event => setPassword(event.target.value)} /></label>{action.error && <p className="form-error">{action.error}</p>}{message && <p className="form-success">{message}</p>}<button className="auth-submit" disabled={action.busy}>Update password</button></form></section></main>
}
