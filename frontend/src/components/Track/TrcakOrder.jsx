import { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { accountApi, getApiErrorMessage } from "../../api"
import useAuth from "../common/useAuth"
import Newsletter from "../common/Newsletter"
import ServiceBenefits from "../common/ServiceBenefits"

const orderDate = (date) => new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(date))
const steps = [["In Progress", "Order received"], ["Shipped", "Shipped"], ["Delivered", "Delivered"]]

export default function TrcakOrder() {
  const [params] = useSearchParams()
  const { user, isLoading } = useAuth()
  const [orderId, setOrderId] = useState(params.get("order") ?? "")
  const [order, setOrder] = useState(null)
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)

  const track = async (event) => {
    event.preventDefault()
    setPending(true)
    setError("")
    setOrder(null)
    try {
      const { data } = await accountApi.trackOrder(orderId.trim())
      setOrder(data.order)
    } catch (error) {
      setError(getApiErrorMessage(error, "Your order could not be found."))
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <main className="mx-auto min-h-[500px] w-full max-w-xl px-4 py-10">
        <section className="rounded-xl border border-[#ddd] p-6 sm:p-8">
          <h1 className="text-2xl font-semibold">Track Your Order</h1>
          {isLoading ? <p className="mt-4" role="status">Checking your account…</p> : user ? (
            <>
              <p className="mt-2 text-sm text-[#555]">Enter an order ID from <Link to="/myaccount?tab=Orders" className="text-[#0866c2] underline">My Orders</Link>.</p>
              <form onSubmit={track} className="mt-4 flex flex-wrap items-end gap-3">
                <label className="min-w-0 flex-1 text-sm">Order ID
                  <input type="text" required maxLength={80} value={orderId} onChange={(event) => setOrderId(event.target.value)} className="mt-1 w-full rounded border border-[#ccc] px-3 py-2" />
                </label>
                <button type="submit" disabled={pending} className="rounded bg-[#0866c2] px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Track Order</button>
              </form>
              {error && <p role="alert" className="mt-4 text-sm text-rose-700">{error}</p>}
              {order && (
                <div className="mt-6" role="status">
                  <p className="break-all text-sm font-medium">{order.id}</p>
                  <p className="mt-1 font-semibold">{order.status}</p>
                  <p className="mt-1 text-sm text-[#555]">Placed {orderDate(order.createdAt)} · Payment {order.paymentStatus.toLowerCase()}</p>
                  {steps.some(([status]) => status === order.status) && (
                    <ol className="mt-5 grid gap-3 border-t border-[#ddd] pt-4 sm:grid-cols-3">
                      {steps.map(([status, label], index) => {
                        const date = [order.createdAt, order.shippedAt, order.deliveredAt][index]
                        return <li key={status} className={date ? "text-sm font-medium" : "text-sm text-[#666]"}>{label}{date && <span className="block text-xs text-[#555]">{orderDate(date)}</span>}</li>
                      })}
                    </ol>
                  )}
                </div>
              )}
            </>
          ) : <p className="mt-4 text-sm"><Link to="/login?next=%2Ftrack-order" className="text-[#0866c2] underline">Sign in</Link> to track your orders.</p>}
        </section>
      </main>
      <ServiceBenefits />
      <Newsletter />
    </>
  )
}
