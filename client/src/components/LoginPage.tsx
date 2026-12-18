import { useState } from 'react'
import type { FormEvent } from 'react'
import { AlertCircle, ArrowRight, Eye, EyeOff, LockKeyhole, UserRound, BookOpen } from 'lucide-react'
import { apiFetch } from '../api'

type LoginPageProps = {
  onLogin: (token: string) => void
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [username, setUsername] = useState('staff')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Invalid username or password')
      }

      localStorage.setItem('library_token', data.token)
      onLogin(data.token)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="solo-login-page">
      <section className="login-modal" aria-labelledby="login-title">
        <header className="login-modal-header">
          <div className="login-modal-logo"><BookOpen size={30} strokeWidth={1.8} /></div>
          <div>
            <span className="login-modal-kicker">STAFF PORTAL</span>
            <h1 id="login-title">Library Circulation</h1>
          </div>
        </header>

        <div className="login-modal-body">
          <div className="login-modal-title">
            <h2>Sign in</h2>
            <p>Enter your credentials to access the circulation system.</p>
          </div>

          <form onSubmit={submit}>
            <label>
              <span>Username</span>
              <div className="login-input"><UserRound size={17} /><input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Enter username" autoComplete="username" required /></div>
            </label>

            <label>
              <span>Password</span>
              <div className="login-input"><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter password" autoComplete="current-password" required /><button type="button" className="password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>
            </label>

            {error && <div className="form-error"><AlertCircle size={16} />{error}</div>}

            <button className="login-submit login-modal-submit" type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'} {!loading && <ArrowRight size={17} />}</button>
          </form>
        </div>
      </section>
    </main>
  )
}
