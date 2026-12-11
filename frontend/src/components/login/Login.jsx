import { useState } from "react"
import { FiEye, FiEyeOff, FiLock, FiMail } from "react-icons/fi"
import { Link, useNavigate } from "react-router-dom"
import { getApiErrorMessage, userApi } from "../../api"
import useAuth from "../common/useAuth"

const REMEMBERED_EMAIL_KEY = "petcare-remembered-email"

const loadRememberedEmail = () => {
  try {
    return window.localStorage.getItem(REMEMBERED_EMAIL_KEY) ?? ""
  } catch (error) {
    console.error("Could not load remembered email.", error)
    return ""
  }
}

const Login = () => {
  const navigate = useNavigate()
  const next = new URLSearchParams(window.location.search).get("next")
  const destination = ["/admin", "/checkout", "/track-order"].includes(next) ? next : "/myaccount"
  const { setUser } = useAuth()
  const [email, setEmail] = useState(loadRememberedEmail)
  const [password, setPassword] = useState("")
  const [rememberMe, setRememberMe] = useState(Boolean(email))
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  const handleSubmit = async (event) => {
    event.preventDefault()
    setErrorMessage("")

    try {
      setLoading(true)
      const response = await userApi.login({ email: email.trim(), password })

      if (response.status !== 200 || response.data?.message !== "login success") {
        throw new Error(response.data?.message || "Unable to sign in.")
      }
      if (!response.data?.user) {
        throw new Error("Sign in succeeded but account details could not be loaded.")
      }
      setUser(response.data.user)

      try {
        if (rememberMe) {
          window.localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim())
        } else {
          window.localStorage.removeItem(REMEMBERED_EMAIL_KEY)
        }
      } catch (storageError) {
        console.error("Could not update remembered email.", storageError)
      }

      navigate(destination)
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          error instanceof Error
            ? error.message
            : "Unable to connect to the sign-in service. Please try again.",
        ),
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-[min(70vh,680px)] w-full items-center justify-center px-4 py-12 sm:py-16">
      <section className="w-full max-w-[376px]">
        <h1 className="text-center text-[28px] font-semibold leading-tight text-[#323232] sm:text-[30px]">
          Sign In
        </h1>
        <p className="mt-2 text-center text-xs text-[#555] sm:text-[13px]">
          Welcome back! Please enter your details
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled
            title="Google sign-in is not configured"
            className="flex h-10 items-center justify-center gap-2 rounded bg-[#edeef2] px-2 text-xs text-[#777] opacity-80"
          >
            <img src="/google.png" alt="" className="size-4 object-contain" />
            <span>Sign in with Google</span>
          </button>
          <button
            type="button"
            disabled
            title="Apple sign-in is not configured"
            className="flex h-10 items-center justify-center gap-2 rounded bg-[#edeef2] px-2 text-xs text-[#777] opacity-80"
          >
            <img src="/apple.png" alt="" className="size-4 object-contain" />
            <span>Sign in with Apple</span>
          </button>
        </div>
        <p className="sr-only">
          Google and Apple sign-in are not configured. Sign in with email below.
        </p>

        <div className="my-7 flex items-center gap-3 text-xs text-[#777]">
          <span className="h-px flex-1 bg-[#dedede]" />
          <span>Or</span>
          <span className="h-px flex-1 bg-[#dedede]" />
        </div>

        <form onSubmit={handleSubmit}>
          <label htmlFor="login-email" className="sr-only">
            Email address
          </label>
          <div className="flex h-10 items-center gap-2 rounded border border-[#d8d8d8] px-2 text-[#999] transition-colors focus-within:border-[#0866c2]">
            <FiMail className="size-4 shrink-0" aria-hidden="true" />
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter email address"
              className="h-full min-w-0 flex-1 bg-transparent text-xs text-[#333] outline-none placeholder:text-[#999]"
            />
          </div>

          <label htmlFor="login-password" className="sr-only">
            Password
          </label>
          <div className="mt-3 flex h-10 items-center gap-2 rounded border border-[#d8d8d8] px-2 text-[#999] transition-colors focus-within:border-[#0866c2]">
            <FiLock className="size-4 shrink-0" aria-hidden="true" />
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Password"
              className="h-full min-w-0 flex-1 bg-transparent text-xs text-[#333] outline-none placeholder:text-[#999]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="grid size-7 shrink-0 place-items-center text-[#999] hover:text-[#555]"
            >
              {showPassword ? (
                <FiEyeOff className="size-4" aria-hidden="true" />
              ) : (
                <FiEye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 text-xs">
            <label className="flex cursor-pointer items-center gap-2 text-[#777]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
                className="size-[18px] accent-[#0866c2]"
              />
              Remember me
            </label>
            <Link
              to="/forgot-password"
              className="text-[#0866c2] transition-colors hover:text-[#0754a0] hover:underline"
            >
              Forgot Password?
            </Link>
          </div>

          {errorMessage && (
            <p className="mt-4 text-xs leading-5 text-rose-700" role="alert">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-9 min-h-[38px] w-full rounded-md bg-[#ffac00] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#ec9d00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffac00] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-[#888]">
          Don’t have an account yet?{" "}
          <Link
            to="/register"
            className="text-[#0866c2] underline underline-offset-2 hover:text-[#0754a0]"
          >
            Register here
          </Link>
        </p>
      </section>
    </main>
  )
}

export default Login
