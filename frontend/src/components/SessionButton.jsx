import { useRef, useState } from 'react'
import { request } from '../lib/api'

/* ===== Sign in and out; nothing is shown when the server has no password set ===== */
export function SessionButton({ session, onChange }) {
  const dialog = useRef(null)
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  if (!session?.enabled) return null

  async function signOut() {
    await request('/auth/logout', { method: 'POST' }).catch(() => {})
    onChange()
  }

  async function signIn(e) {
    e.preventDefault()
    setError(null)
    try {
      await request('/auth/login', { method: 'POST', body: { password } })
      setPassword('')
      dialog.current.close()
      onChange()
    } catch (err) {
      setError(err.message)
    }
  }

  if (session.signed_in) return <button className="btn btn-secondary btn-sm" onClick={signOut}>Sign Out</button>
  return (
    <>
      <button className="btn btn-primary btn-sm" onClick={() => dialog.current.showModal()}>🔑 Sign In</button>
      <dialog ref={dialog} className="sign-in" aria-labelledby="sign-in-title">
        <form onSubmit={signIn}>
          <h3 id="sign-in-title" className="panel-title">Owner Sign In</h3>
          <p className="panel-subtitle">Needed to switch relays and close alerts</p>
          <div className="form-field">
            <label className="form-label" htmlFor="owner-password">Password</label>
            <input id="owner-password" type="password" autoComplete="current-password" required className="form-input-text" value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          {error && <div className="notice error" role="alert">{error}</div>}
          <div className="sign-in-actions">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => dialog.current.close()}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm">Sign In</button>
          </div>
        </form>
      </dialog>
    </>
  )
}
