import { useState } from "react"
import { Link, useLocation } from "react-router-dom"
import { getApiErrorMessage, userApi } from "../../api"
import useAuth from "../common/useAuth"

export default function SetNewPassword() {
  const { hash } = useLocation()
  const { setUser } = useAuth()
  const token = new URLSearchParams(hash.slice(1)).get("token")
  const [password, setPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState("")
  const [completed, setCompleted] = useState(false)

  const resetPassword = async (event) => {
    event.preventDefault()
    if (password !== confirmation) {
      setMessage("Passwords do not match.")
      return
    }
    setPending(true)
    setMessage("")
    try {
      const { data } = await userApi.resetPassword(token, password)
      setUser(null)
      setCompleted(true)
      setMessage(data.message)
    } catch (error) {
      setMessage(getApiErrorMessage(error, "Your password could not be reset."))
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="mx-auto min-h-[480px] w-full max-w-lg px-4 py-12">
      <section className="rounded-xl border border-[#ddd] p-6 sm:p-8">
        <h1 className="text-2xl font-semibold">Set New Password</h1>
        {!completed && /^[0-9a-f]{64}$/.test(token ?? "") && (
          <form onSubmit={resetPassword} className="mt-5 space-y-4">
            <label className="block text-sm">New password
              <input required type="password" autoComplete="new-password" minLength={8} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 w-full rounded border border-[#ccc] px-3 py-2" />
            </label>
            <label className="block text-sm">Confirm password
              <input required type="password" autoComplete="new-password" minLength={8} maxLength={72} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="mt-1 w-full rounded border border-[#ccc] px-3 py-2" />
            </label>
            <button type="submit" disabled={pending} className="w-full rounded bg-[#0866c2] px-4 py-2 font-medium text-white disabled:opacity-50">Update Password</button>
          </form>
        )}
        {message && <p role="status" className="mt-4 text-sm">{message}</p>}
        {completed ? (
          <Link to="/login" className="mt-5 inline-block text-sm text-[#0866c2] hover:underline">Sign In</Link>
        ) : (
          <Link to="/forgot-password" className="mt-5 inline-block text-sm text-[#0866c2] hover:underline">Request a new reset link</Link>
        )}
      </section>
    </main>
  )
}
