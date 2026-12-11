import { useEffect, useState } from "react"
import { Link, Navigate } from "react-router-dom"
import { getApiErrorMessage, storeApi } from "../../api"
import { useCatalog } from "../common/catalogContext"
import useAuth from "../common/useAuth"
import AdminProducts from "./AdminProducts"

const EMPTY_COUPON = { code: "", percent: 10, active: true, expiresAt: "" }
const toLocalDateTime = (value) => {
  if (!value) return ""
  const date = new Date(value)
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 16)
}
const inputStyle = "mt-1 w-full rounded border border-[#ccc] px-3 py-2"
const buttonStyle = "rounded bg-[#0866c2] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
const money = (amount) => `$${Number(amount).toFixed(2)}`

export default function Admin() {
  const { user, isLoading } = useAuth()
  const { refresh } = useCatalog()
  const [tab, setTab] = useState("Products")
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [coupon, setCoupon] = useState(EMPTY_COUPON)
  const [editingCoupon, setEditingCoupon] = useState(false)
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")

  useEffect(() => {
    if (user?.role !== "admin") return
    let active = true
    const requests = { Orders: () => storeApi.adminOrders(page), Products: storeApi.adminProducts, Coupons: storeApi.adminCoupons }
    const request = requests[tab]()
    request.then(({ data }) => {
      if (active) setData({ tab, page, revision, ...data })
    }).catch((error) => {
      if (active) setData({ tab, page, revision, error: getApiErrorMessage(error, "Could not load store data.") })
    })
    return () => { active = false }
  }, [tab, page, revision, user?.role])

  const current = data?.tab === tab && data.page === page && data.revision === revision ? data : null
  const reload = () => setRevision((value) => value + 1)

  const saveCoupon = async (event) => {
    event.preventDefault()
    setBusy(true)
    setMessage("")
    try {
      const data = { ...coupon, expiresAt: coupon.expiresAt ? new Date(coupon.expiresAt).toISOString() : null }
      if (editingCoupon) await storeApi.updateCoupon(data)
      else await storeApi.createCoupon(data)
      setCoupon(EMPTY_COUPON)
      setEditingCoupon(false)
      setMessage("Coupon saved.")
      reload()
    } catch (error) {
      setMessage(getApiErrorMessage(error, "Could not save this coupon."))
    } finally {
      setBusy(false)
    }
  }

  const deliver = async (order, status) => {
    setBusy(true)
    setMessage("")
    try {
      await storeApi.updateOrderStatus(order.id, status)
      setMessage(`Order marked as ${status.toLowerCase()}.`)
      reload()
    } catch (error) {
      setMessage(getApiErrorMessage(error, "Could not update this order."))
    } finally {
      setBusy(false)
    }
  }

  if (isLoading) return <main className="p-8">Loading your account…</main>
  if (!user) return <Navigate to="/login?next=/admin" replace />
  if (user.role !== "admin") return <main className="p-8">Administrator access is required.</main>

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Store Admin</h1>
        <Link to="/myaccount" className="text-sm text-[#0866c2] hover:underline">My Account</Link>
      </div>
      <div className="flex flex-wrap gap-3 border-b border-[#ddd] pb-4">
        {["Products", "Orders", "Coupons"].map((name) => (
          <button key={name} type="button" aria-pressed={tab === name} onClick={() => {
            setTab(name)
            setMessage("")
          }} className={tab === name ? buttonStyle : "rounded border px-4 py-2 text-sm"}>
            {name}
          </button>
        ))}
        <button type="button" onClick={reload} className="ml-auto px-3 text-sm text-[#0866c2] underline">Refresh</button>
      </div>
      {message && <p className="my-3 text-sm" role="status">{message}</p>}
      {current?.error && <p className="my-4 text-rose-700" role="alert">{current.error}</p>}
      {!current && <p className="my-6" role="status">Loading {tab.toLowerCase()}…</p>}

      {tab === "Orders" && current?.orders && (
        <>
          {current.orders.length === 0 && <p className="my-6">No orders yet.</p>}
          <ul className="divide-y divide-[#ddd]">
            {current.orders.map((order) => {
              const { shippingAddress: address } = order
              const status = { "In Progress": "Shipped", Shipped: "Delivered" }[order.status]
              return (
                <li key={order.id} className="grid gap-4 py-5 md:grid-cols-[1fr_1fr_auto]">
                  <div>
                    <h2 className="break-all font-semibold">{order.id}</h2>
                    <p className="mt-1 text-sm">{order.status} · {money(order.total)} · {order.paymentStatus}</p>
                    <p className="text-sm">{order.paymentMethod === "stripe" ? "Online card payment" : "Cash on Delivery"}</p>
                    <ul className="mt-2 text-sm text-[#555]">{order.items.map(({ product, quantity }) =>
                      <li key={product.id}>{product.name} × {quantity}</li>,
                    )}</ul>
                  </div>
                  <div className="text-sm">
                    <p className="font-semibold">{address.firstName} {address.lastName}</p>
                    <p>{address.address1} {address.address2}</p>
                    <p>{address.city}, {address.state} {address.postalCode}, {address.country}</p>
                    <p>{address.phone}</p>
                    {order.notes && <p className="mt-2 whitespace-pre-wrap">{order.notes}</p>}
                  </div>
                  {status && (
                    <div className="flex flex-wrap items-start gap-2 md:flex-col">
                      <button type="button" disabled={busy} onClick={() => deliver(order, status)} className={buttonStyle}>Mark as {status.toLowerCase()}</button>
                      {order.status === "In Progress" && order.paymentMethod === "cash-on-delivery" && (
                        <button type="button" disabled={busy} onClick={() => deliver(order, "Cancelled")} className="rounded border border-rose-600 px-4 py-2 text-sm font-medium text-rose-700 disabled:opacity-50">Cancel order</button>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          {(page > 1 || current.hasMore) && (
            <nav className="mt-4 flex items-center gap-4" aria-label="Order pages">
              <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className={buttonStyle}>Previous</button>
              <span>Page {page}</span>
              <button type="button" disabled={!current.hasMore} onClick={() => setPage(page + 1)} className={buttonStyle}>Next</button>
            </nav>
          )}
        </>
      )}

      {tab === "Products" && (
        <AdminProducts products={data?.tab === "Products" ? data.products : undefined} onReload={reload} onChange={() => { reload(); refresh() }} />
      )}
      {tab === "Coupons" && current?.coupons && (
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_1.3fr]">
          <form onSubmit={saveCoupon} className="grid content-start gap-3 rounded border border-[#ddd] p-4">
            <h2 className="text-lg font-semibold">{editingCoupon ? "Edit Coupon" : "Add Coupon"}</h2>
            <label className="text-sm">
              Coupon code
              <input required readOnly={editingCoupon} maxLength={32} pattern="[a-zA-Z0-9\-]+" className={inputStyle} value={coupon.code} onChange={(event) => setCoupon({ ...coupon, code: event.target.value.toUpperCase() })} />
            </label>
            <label className="text-sm">
              Discount (%)
              <input required type="number" min="1" max="100" step="1" className={inputStyle} value={coupon.percent} onChange={(event) => setCoupon({ ...coupon, percent: Number(event.target.value) })} />
            </label>
            <label className="text-sm">
              Expiration date and time (optional)
              <input type="datetime-local" className={inputStyle} value={coupon.expiresAt} onChange={(event) => setCoupon({ ...coupon, expiresAt: event.target.value })} />
            </label>
            <label className="flex gap-2 text-sm">
              <input type="checkbox" checked={coupon.active} onChange={(event) => setCoupon({ ...coupon, active: event.target.checked })} />
              Active
            </label>
            <div className="flex items-center gap-3">
              <button type="submit" disabled={busy} className={buttonStyle}>Save Coupon</button>
              <button type="button" onClick={() => { setCoupon(EMPTY_COUPON); setEditingCoupon(false) }} className="text-sm text-[#0866c2]">Clear</button>
            </div>
          </form>
          <ul className="divide-y divide-[#ddd]">
            {current.coupons.map((entry) => (
              <li key={entry.code} className="flex items-center justify-between gap-2 py-3">
                <div>
                  <p className="font-medium">{entry.code}</p>
                  <p className="text-sm text-[#555]">{entry.percent}% off · {entry.active ? "Active" : "Inactive"}{entry.expiresAt ? ` · Expires ${new Date(entry.expiresAt).toLocaleString()}` : ""}</p>
                </div>
                <button type="button" aria-label={`Edit coupon ${entry.code}`} onClick={() => {
                  setCoupon({ ...entry, expiresAt: toLocalDateTime(entry.expiresAt) })
                  setEditingCoupon(true)
                }} className="rounded border px-3 py-1.5 text-sm">Edit</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </main>
  )
}
