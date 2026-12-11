import { useState } from "react"
import { getApiErrorMessage, storeApi } from "../../api"
import { newsletterContent } from "./Helper"

const Newsletter = () => {
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState("")

  const [pending, setPending] = useState(false)
  const handleSubmit = async (event) => {
    event.preventDefault()
    setPending(true)
    try {
      const { data } = await storeApi.subscribe(email)
      setMessage(data.message)
      setEmail("")
    } catch (error) {
      setMessage(getApiErrorMessage(error, "Subscription could not be saved."))
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="w-full bg-[#f3bb35]">
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center sm:grid-cols-2">
        <div
          className="min-h-[190px] bg-cover bg-center sm:min-h-72 lg:min-h-[356px]"
          style={{ backgroundImage: `url("${newsletterContent.backgroundImage}")` }}
          role="img"
          aria-label="A pet owner holding a puppy"
        />
        <div className="px-6 py-10 sm:px-8 lg:px-14">
          <h2 className="max-w-xl text-xl font-semibold leading-tight text-white sm:text-2xl lg:text-4xl">
            {newsletterContent.title}
          </h2>
          <form
            className="mt-5 flex min-h-12 w-full max-w-md overflow-hidden rounded bg-white p-1 sm:mt-6"
            onSubmit={handleSubmit}
          >
            <label className="sr-only" htmlFor="newsletter-email">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              required
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                setMessage("")
              }}
              placeholder={newsletterContent.emailPlaceholder}
              className="min-w-0 flex-1 px-2 text-base text-[#323232] outline-none sm:px-3"
            />
            <button
              type="submit"
              disabled={pending}
              className="min-h-10 shrink-0 rounded bg-[#0866c2] px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0754a0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0866c2] sm:min-h-11 sm:px-4"
            >
              {newsletterContent.buttonLabel}
            </button>
          </form>
          {message && (
            <p className="mt-2 text-sm text-white" role="status">
              {message}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

export default Newsletter
