import { useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { errorMessage } from '../../api/http'
import './LoginPage.css'

export default function RegisterPage({ onRegistered }: { onRegistered: () => void }) {
  const { register } = useAuth()
  const [name, setName] = useState('')
  const [userName, setUserName] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await register(name.trim(), userName.trim(), password)
      onRegistered()
    } catch (err) {
      setError(errorMessage(err, 'Registration failed.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="login-panel" aria-labelledby="page-title">
      <a className="login-back" href="/login">← Back to sign in</a>
      <h1 id="page-title">Register</h1>
      <p className="text-muted">Create a GameShelf member account.</p>
      <form className="login-form" onSubmit={submit} aria-busy={busy}>
        <label className="form-field">
          <span className="form-label">Name</span>
          <input className="form-control" value={name} onChange={event => setName(event.target.value)}
            autoComplete="name" maxLength={100} disabled={busy} required />
        </label>
        <label className="form-field">
          <span className="form-label">Username</span>
          <input className="form-control" value={userName} onChange={event => setUserName(event.target.value)}
            autoComplete="username" minLength={3} maxLength={30} disabled={busy} required />
        </label>
        <label className="form-field">
          <span className="form-label">Password</span>
          <input className="form-control" type="password" value={password} onChange={event => setPassword(event.target.value)}
            autoComplete="new-password" minLength={8} maxLength={72} disabled={busy} required />
          <span className="form-help">Use at least 8 characters.</span>
        </label>
        {error && <p className="alert alert--error" role="alert">{error}</p>}
        <button type="submit" className="button button--primary login-submit" disabled={busy}>
          {busy ? 'Registering…' : 'Register'}
        </button>
      </form>
    </section>
  )
}
