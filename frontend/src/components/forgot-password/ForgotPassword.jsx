import { useState } from "react"
import { Link } from "react-router-dom"
import { getApiErrorMessage, userApi } from "../../api"

export default function ForgotPassword() {
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState("")
  const [pending, setPending] = useState(false)

  const requestReset = async (event) => {
    event.preventDefault()
    setPending(true)
    setMessage("")
    try {
      const { data } = await userApi.requestReset(email)
      setMessage(data.message)
    } catch (error) {
      setMessage(getApiErrorMessage(error, "The reset link could not be requested."))
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="mx-auto min-h-[480px] w-full max-w-lg px-4 py-12">
      <section className="rounded-xl border border-[#ddd] p-6 sm:p-8">
        <h1 className="text-2xl font-semibold">Forgot Password?</h1>
        <p className="mt-2 text-sm text-[#555]">Enter your account email to get a password reset link.</p>
        <form onSubmit={requestReset} className="mt-5 space-y-4">
          <label className="block text-sm">Email address
            <input type="email" required autoComplete="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded border border-[#ccc] px-3 py-2" />
          </label>
          <button type="submit" disabled={pending} className="w-full rounded bg-[#0866c2] px-4 py-2 font-medium text-white disabled:opacity-50">Send Reset Link</button>
        </form>
        {message && <p role="status" className="mt-4 text-sm">{message}</p>}
        <Link to="/login" className="mt-5 inline-block text-sm text-[#0866c2] hover:underline">Back to Sign In</Link>
      </section>
    </main>
  )
}
