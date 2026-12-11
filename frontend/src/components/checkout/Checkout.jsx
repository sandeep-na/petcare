import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { useCatalog } from "../common/catalogContext"
import { FiCheck, FiPackage, FiX } from "react-icons/fi"
import { accountApi, getApiErrorMessage } from "../../api"
import useAuth from "../common/useAuth"
import Newsletter from "../common/Newsletter"
import ServiceBenefits from "../common/ServiceBenefits"
import { useCart } from "../common/useCart"

const formatPrice = (price) => `$${Number(price).toFixed(2)}`
const CHECKOUT_KEY = "petcare-checkout-request"

const Checkout = () => {
  const { cartItems, cartError, cartLoading, cartVersion, quote, couponCode: appliedCode, applyCoupon, refreshQuote } = useCart()
  const { onlinePayment, refresh: refreshCatalog } = useCatalog()
  const currentRequest = useRef(null)
  const { user, isLoading: isAuthLoading } = useAuth()
  const [checkoutAccount, setCheckoutAccount] = useState(null)
  const [checkoutLoadAttempt, setCheckoutLoadAttempt] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [couponOpen, setCouponOpen] = useState(false)
  const [couponCode, setCouponCode] = useState(appliedCode)
  const [applyingCoupon, setApplyingCoupon] = useState(false)
  const [couponMessage, setCouponMessage] = useState("")
  const [shippingPreference, setShippingPreference] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState("cash-on-delivery")
  const [orderMessage, setOrderMessage] = useState("")
  const [placedOrder, setPlacedOrder] = useState(null)
  const accountUserId = user?.id
  const currentCheckoutAccount =
    checkoutAccount?.userId === accountUserId ? checkoutAccount : null
  const savedAddresses = currentCheckoutAccount?.addresses ?? {
    billing: null,
    shipping: null,
  }
  const accountProfile = currentCheckoutAccount?.profile ?? null
  const checkoutLoadError = currentCheckoutAccount?.error ?? ""
  const shipToDifferentAddress =
    shippingPreference?.userId === (accountUserId ?? "guest")
      ? shippingPreference.value
      : Boolean(savedAddresses.shipping && Object.keys(savedAddresses.shipping)
          .some((field) => field !== "email" && savedAddresses.shipping[field] !== savedAddresses.billing?.[field]))

  useEffect(() => {
    let active = true
    if (isAuthLoading || !accountUserId) return () => { active = false }
    accountApi.get()
      .then(({ data }) => {
        if (!active) return
        setCheckoutAccount({
          userId: accountUserId,
          addresses: data.addresses ?? { billing: null, shipping: null },
          profile: data.profile ?? null,
        })
      })
      .catch((error) => {
        if (active) {
          setCheckoutAccount({
            userId: accountUserId,
            addresses: { billing: null, shipping: null },
            profile: null,
            error: getApiErrorMessage(error, "Saved checkout details could not be loaded."),
          })
        }
      })
    return () => { active = false }
  }, [checkoutLoadAttempt, isAuthLoading, accountUserId])

  const { subtotal, discount, shipping, total } = quote ?? {}

  const applyCheckoutCoupon = async (event) => {
    event.preventDefault()
    setApplyingCoupon(true)
    try {
      const code = await applyCoupon(couponCode)
      setCouponMessage(code ? `${code} applied.` : "Coupon removed.")
    } catch (error) {
      setCouponMessage(getApiErrorMessage(error, "Your coupon could not be applied."))
    } finally {
      setApplyingCoupon(false)
    }
  }

  const placeOrder = async (event) => {
    event.preventDefault()
    if (!user || !quote || cartVersion == null || checkoutLoadError || isSubmitting) return

    setIsSubmitting(true)
    setOrderMessage("")
    try {
      const fingerprint = JSON.stringify([user.id, cartVersion, paymentMethod])
      let previous = currentRequest.current
      try {
        previous ??= JSON.parse(sessionStorage.getItem(CHECKOUT_KEY) || "null")
      } catch {
        // The request reference still survives retries in this checkout.
      }
      const requestId = previous?.fingerprint === fingerprint ? previous.requestId : crypto.randomUUID()
      currentRequest.current = { fingerprint, requestId }
      try {
        sessionStorage.setItem(CHECKOUT_KEY, JSON.stringify(currentRequest.current))
      } catch {
        // Storage can be disabled by the browser.
      }

      const formData = new FormData(event.currentTarget)
      const getValue = (name) => String(formData.get(name) ?? "").trim()
      const billingAddress = {
        firstName: getValue("firstName"),
        lastName: getValue("lastName"),
        country: getValue("country"),
        address1: getValue("address"),
        address2: getValue("address2"),
        city: getValue("city"),
        state: getValue("state"),
        postalCode: getValue("postalCode"),
        phone: getValue("phone"),
        email: getValue("email"),
      }
      const shippingAddress = shipToDifferentAddress
        ? {
            ...billingAddress,
            firstName: getValue("shippingFirstName"),
            lastName: getValue("shippingLastName"),
            country: getValue("shippingCountry"),
            address1: getValue("shippingAddress"),
            address2: getValue("shippingAddress2"),
            city: getValue("shippingCity"),
            state: getValue("shippingState"),
            postalCode: getValue("shippingPostalCode"),
            phone: getValue("shippingPhone"),
          }
        : billingAddress

      const { data } = await accountApi.createOrder({
        requestId,
        cartVersion,
        expectedTotal: total,
        billingAddress,
        shippingAddress,
        notes: getValue("orderNotes"),
        paymentMethod,
      })
      currentRequest.current = null
      try {
        sessionStorage.removeItem(CHECKOUT_KEY)
      } catch {
        // The order is already saved.
      }
      void refreshQuote()
      refreshCatalog()
      if (data.checkoutUrl) window.location.assign(data.checkoutUrl)
      else setPlacedOrder(data.order)
    } catch (error) {
      setOrderMessage(getApiErrorMessage(error, "Your order could not be confirmed. Try again to check its status."))
      if (error.response?.status === 409) refreshQuote()
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isAuthLoading || cartLoading || (user && !currentCheckoutAccount)) {
    return (
      <main className="flex min-h-[50vh] items-center justify-center px-4 text-sm text-[#666]">
        Loading your checkout details...
      </main>
    )
  }

  return (
    <>
      <main className="mx-auto w-full max-w-[1256px] px-4 pb-10">
        <nav aria-label="Breadcrumb" className="py-4 text-xs text-[#777]">
          <Link to="/" className="hover:text-[#0866c2]">Homepage</Link>
          <span className="mx-2" aria-hidden="true">&gt;</span>
          <Link to="/shop" className="hover:text-[#0866c2]">Shop</Link>
          <span className="mx-2" aria-hidden="true">&gt;</span>
          <span className="text-[#0866c2]" aria-current="page">Checkout</span>
        </nav>

        <button
          type="button"
          onClick={() => setCouponOpen((isOpen) => !isOpen)}
          aria-expanded={couponOpen}
          className="w-full bg-[#0866c2] px-4 py-3 text-left text-sm text-white sm:px-6"
        >
          Have a coupon?{" "}
          <span className="underline underline-offset-2">
            Click here to enter your code.
          </span>
        </button>

        {couponOpen && (
          <form
            onSubmit={applyCheckoutCoupon}
            className="flex flex-wrap gap-2 border border-t-0 border-[#ddd] p-4"
          >
            <label htmlFor="checkout-coupon" className="sr-only">
              Coupon code
            </label>
            <input
              id="checkout-coupon"
              value={couponCode}
              onChange={(event) => {
                setCouponCode(event.target.value)
                setCouponMessage("")
              }}
              placeholder="Coupon code"
              className="min-w-0 flex-1 rounded border border-[#ddd] px-3 py-2 text-sm outline-none focus:border-[#0866c2] sm:max-w-xs"
            />
            <button
              type="submit"
              disabled={applyingCoupon}
              className="rounded bg-[#ffac00] px-5 py-2 text-sm font-semibold text-white hover:bg-[#ec9d00]"
            >
              Apply coupon
            </button>
            {couponMessage && (
              <p className="w-full text-sm text-[#555]" role="status">
                {couponMessage}
              </p>
            )}
          </form>
        )}

        {cartError && (
          <div className="mt-4 rounded bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <p role="alert">{cartError}</p>
            <button type="button" onClick={refreshQuote} className="mt-2 font-semibold underline">Refresh cart</button>
          </div>
        )}
        {checkoutLoadError && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
            <span>{checkoutLoadError}</span>
            <button
              type="button"
              onClick={() => setCheckoutLoadAttempt((attempt) => attempt + 1)}
              className="font-semibold underline underline-offset-2"
            >
              Retry
            </button>
          </div>
        )}

        {cartItems.length === 0 ? (
          <section className="my-8 rounded-md border border-dashed border-[#ddd] px-5 py-14 text-center">
            <h1 className="text-xl font-semibold text-[#323232]">
              Your cart is empty
            </h1>
            <p className="mt-2 text-sm text-[#777]">
              Add products before proceeding to checkout.
            </p>
            <Link
              to="/shop"
              className="mt-5 inline-flex rounded bg-[#ffac00] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ec9d00]"
            >
              Continue Shopping
            </Link>
          </section>
        ) : (
          <form
            onSubmit={placeOrder}
            className="grid items-start gap-8 py-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.98fr)] lg:gap-10 lg:py-9"
          >
            <section>
              <h1 className="mb-5 text-xl font-semibold text-[#323232] sm:text-2xl">
                Billing Details
              </h1>
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-[#555]">
                    First name <span className="text-red-600">*</span>
                    <input
                      name="firstName"
                      autoComplete="given-name"
                      required
                      defaultValue={savedAddresses.billing?.firstName ?? accountProfile?.fullName?.trim().split(/\s+/)[0] ?? ""}
                      placeholder="First name"
                      className="mt-1.5 w-full rounded border border-[#ddd] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#0866c2]"
                    />
                  </label>
                  <label className="block text-xs font-medium text-[#555]">
                    Last name <span className="text-red-600">*</span>
                    <input
                      name="lastName"
                      autoComplete="family-name"
                      required
                      defaultValue={savedAddresses.billing?.lastName ?? accountProfile?.fullName?.trim().split(/\s+/).slice(1).join(" ") ?? ""}
                      placeholder="Last name"
                      className="mt-1.5 w-full rounded border border-[#ddd] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#0866c2]"
                    />
                  </label>
                </div>
                <label className="block text-xs font-medium text-[#555]">
                  Country / Region <span className="text-red-600">*</span>
                  <select
                    name="country"
                    autoComplete="country-name"
                    required
                    defaultValue={savedAddresses.billing?.country ?? ""}
                    className="mt-1.5 w-full rounded border border-[#ddd] bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#0866c2]"
                  >
                    <option value="" disabled>Select a country</option>
                    <option>India</option>
                    <option>United States</option>
                    <option>United Kingdom</option>
                    <option>Canada</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-[#555]">
                  Street address <span className="text-red-600">*</span>
                  <input
                    name="address"
                    autoComplete="address-line1"
                    required
                    defaultValue={savedAddresses.billing?.address1 ?? ""}
                    placeholder="House number and street name"
                    className="mt-1.5 w-full rounded border border-[#ddd] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#0866c2]"
                  />
                </label>
                <label className="block text-xs font-medium text-[#555]">
                  Apartment, suite, unit (optional)
                  <input
                    name="address2"
                    autoComplete="address-line2"
                    defaultValue={savedAddresses.billing?.address2 ?? ""}
                    placeholder="Apartment, suite, unit"
                    className="mt-1.5 w-full rounded border border-[#ddd] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#0866c2]"
                  />
                </label>
                <label className="block text-xs font-medium text-[#555]">
                  Town / City <span className="text-red-600">*</span>
                  <input
                    name="city"
                    autoComplete="address-level2"
                    required
                    defaultValue={savedAddresses.billing?.city ?? ""}
                    placeholder="Town / City"
                    className="mt-1.5 w-full rounded border border-[#ddd] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#0866c2]"
                  />
                </label>
                <label className="block text-xs font-medium text-[#555]">
                  State <span className="text-red-600">*</span>
                  <select
                    name="state"
                    autoComplete="address-level1"
                    required
                    defaultValue={savedAddresses.billing?.state ?? ""}
                    className="mt-1.5 w-full rounded border border-[#ddd] bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#0866c2]"
                  >
                    <option value="" disabled>Select an option...</option>
                    <option>Haryana</option>
                    <option>Delhi</option>
                    <option>Maharashtra</option>
                    <option>Karnataka</option>
                    <option>Other</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-[#555]">
                  ZIP Code <span className="text-red-600">*</span>
                  <input
                    name="postalCode"
                    autoComplete="postal-code"
                    required
                    defaultValue={savedAddresses.billing?.postalCode ?? ""}
                    placeholder="PIN / ZIP Code"
                    className="mt-1.5 w-full rounded border border-[#ddd] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#0866c2]"
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-[#555]">
                    Phone <span className="text-red-600">*</span>
                    <input
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      required
                      defaultValue={savedAddresses.billing?.phone ?? ""}
                      placeholder="Phone number"
                      className="mt-1.5 w-full rounded border border-[#ddd] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#0866c2]"
                    />
                  </label>
                  <label className="block text-xs font-medium text-[#555]">
                    Email address <span className="text-red-600">*</span>
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      defaultValue={savedAddresses.billing?.email ?? accountProfile?.email ?? ""}
                      placeholder="Email address"
                      className="mt-1.5 w-full rounded border border-[#ddd] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#0866c2]"
                    />
                  </label>
                </div>
              </div>

              <label className="mt-5 flex cursor-pointer items-center gap-2 text-sm font-medium text-[#444]">
                <input
                  type="checkbox"
                  checked={shipToDifferentAddress}
                  onChange={(event) => setShippingPreference({
                    userId: accountUserId ?? "guest",
                    value: event.target.checked,
                  })}
                  className="size-4 accent-[#0866c2]"
                />
                Ship To A Different Address?
              </label>

              {shipToDifferentAddress && (
                <div className="mt-4 space-y-3 rounded border border-[#eee] bg-[#fafafa] p-4">
                  <h2 className="text-sm font-semibold text-[#444]">
                    Shipping address
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      name="shippingFirstName"
                      autoComplete="shipping given-name"
                      required
                      defaultValue={savedAddresses.shipping?.firstName ?? ""}
                      placeholder="First name *"
                      aria-label="Shipping first name"
                      className="w-full rounded border border-[#ddd] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0866c2]"
                    />
                    <input
                      name="shippingLastName"
                      autoComplete="shipping family-name"
                      required
                      defaultValue={savedAddresses.shipping?.lastName ?? ""}
                      placeholder="Last name *"
                      aria-label="Shipping last name"
                      className="w-full rounded border border-[#ddd] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0866c2]"
                    />
                  </div>
                  <input
                    name="shippingAddress"
                    autoComplete="shipping address-line1"
                    required
                    defaultValue={savedAddresses.shipping?.address1 ?? ""}
                    placeholder="Street address *"
                    aria-label="Shipping street address"
                    className="w-full rounded border border-[#ddd] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0866c2]"
                  />
                  <input
                    name="shippingAddress2"
                    autoComplete="shipping address-line2"
                    defaultValue={savedAddresses.shipping?.address2 ?? ""}
                    placeholder="Apartment, suite, unit (optional)"
                    aria-label="Shipping apartment, suite, or unit"
                    className="w-full rounded border border-[#ddd] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0866c2]"
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-medium text-[#555]">
                      Country / Region *
                      <select
                        name="shippingCountry"
                        autoComplete="shipping country-name"
                        required
                        defaultValue={savedAddresses.shipping?.country ?? ""}
                        className="mt-1.5 w-full rounded border border-[#ddd] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0866c2]"
                      >
                        <option value="" disabled>Select a country</option>
                        <option>India</option>
                        <option>United States</option>
                        <option>United Kingdom</option>
                        <option>Canada</option>
                      </select>
                    </label>
                    <label className="block text-xs font-medium text-[#555]">
                      State *
                      <select
                        name="shippingState"
                        autoComplete="shipping address-level1"
                        required
                        defaultValue={savedAddresses.shipping?.state ?? ""}
                        className="mt-1.5 w-full rounded border border-[#ddd] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0866c2]"
                      >
                        <option value="" disabled>Select an option...</option>
                        <option>Haryana</option>
                        <option>Delhi</option>
                        <option>Maharashtra</option>
                        <option>Karnataka</option>
                        <option>Other</option>
                      </select>
                    </label>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      name="shippingCity"
                      autoComplete="shipping address-level2"
                      required
                      defaultValue={savedAddresses.shipping?.city ?? ""}
                      placeholder="Town / City *"
                      aria-label="Shipping town or city"
                      className="w-full rounded border border-[#ddd] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0866c2]"
                    />
                    <input
                      name="shippingPostalCode"
                      autoComplete="shipping postal-code"
                      required
                      defaultValue={savedAddresses.shipping?.postalCode ?? ""}
                      placeholder="ZIP Code *"
                      aria-label="Shipping ZIP code"
                      className="w-full rounded border border-[#ddd] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0866c2]"
                    />
                    <input
                      name="shippingPhone"
                      type="tel"
                      autoComplete="shipping tel"
                      required
                      defaultValue={savedAddresses.shipping?.phone ?? savedAddresses.billing?.phone ?? ""}
                      placeholder="Phone number *"
                      aria-label="Shipping phone number"
                      className="w-full rounded border border-[#ddd] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0866c2]"
                    />
                  </div>
                </div>
              )}

              <label className="mt-5 block text-xs font-medium text-[#555]">
                Order notes (optional)
                <textarea
                  name="orderNotes"
                  maxLength={500}
                  rows={3}
                  placeholder="Notes about your order, e.g. special notes for delivery."
                  className="mt-1.5 w-full resize-y rounded border border-[#ddd] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#0866c2]"
                />
              </label>
            </section>

            <section className="rounded-md bg-[#f7f7f7] p-4 sm:p-5">
              <h2 className="mb-4 text-xl font-semibold text-[#323232] sm:text-2xl">
                Your Order
              </h2>
              <div className="flex justify-between border-b border-[#ddd] pb-3 text-sm font-medium text-[#444]">
                <span>Product</span>
                <span>Subtotal</span>
              </div>
              <ul className="divide-y divide-[#ddd]">
                {cartItems.map(({ product, quantity }) => (
                  <li
                    key={product.id}
                    className="flex items-center justify-between gap-4 py-3 text-xs text-[#666] sm:text-sm"
                  >
                    <span className="min-w-0">
                      {product.name} <span aria-label="quantity">× {quantity}</span>
                    </span>
                    <span className="shrink-0">
                      {formatPrice(Number(product.price) * quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <dl className="space-y-3 border-t border-[#ddd] py-4 text-sm">
                <div className="flex justify-between gap-3">
                  <dt>Subtotal</dt>
                  <dd>{quote ? formatPrice(subtotal) : "—"}</dd>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between gap-3 text-green-700">
                    <dt>Coupon discount ({quote.couponPercent}%)</dt>
                    <dd>−{formatPrice(discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-3">
                  <dt>Shipping</dt>
                  <dd className="text-right">
                    Flat rate: {quote ? formatPrice(shipping) : "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 border-t border-[#ddd] pt-3 font-semibold">
                  <dt>Total</dt>
                  <dd className="text-lg text-[#0866c2]">{quote ? formatPrice(total) : "—"}</dd>
                </div>
              </dl>

              <fieldset className="divide-y divide-[#ddd] border-y border-[#ddd]">
                <legend className="sr-only">Payment method</legend>
                {[
                  ["cash-on-delivery", "Cash on Delivery"],
                  ...(onlinePayment ? [["stripe", "Pay online by card"]] : []),
                ].map(([value, label]) => (
                  <label
                    key={value}
                    className="flex cursor-pointer items-center gap-2 py-3 text-sm text-[#444]"
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={value}
                      checked={paymentMethod === value}
                      onChange={(event) => setPaymentMethod(event.target.value)}
                      className="size-4 accent-[#0866c2]"
                    />
                    {label}
                  </label>
                ))}
              </fieldset>

              {orderMessage && (
                <p className="mt-4 rounded bg-amber-50 p-3 text-sm text-amber-800" role="status">
                  {orderMessage}
                </p>
              )}
              {!user && (
                <p className="mt-3 text-sm text-[#555]">
                  <Link to="/login?next=%2Fcheckout" className="font-semibold text-[#0866c2] hover:underline">
                    Sign in or register
                  </Link>{" "}
                  to save this order to your account.
                </p>
              )}
              <button
                type="submit"
                disabled={isSubmitting || !user || !quote || cartVersion == null || Boolean(checkoutLoadError)}
                className="mt-5 w-full rounded bg-[#ffac00] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#ec9d00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffac00] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Saving Order..." : "Place Order"}
              </button>
            </section>
          </form>
        )}
      </main>
      <ServiceBenefits />
      <Newsletter />
      {placedOrder && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 px-4 py-6">
          <section
            aria-labelledby="order-success-title"
            aria-describedby="order-success-description"
            aria-modal="true"
            role="dialog"
            className="relative w-full max-w-[606px] rounded-xl bg-white px-6 pb-7 pt-10 text-center shadow-xl sm:px-[34px] sm:pb-[35px] sm:pt-12"
          >
            <button
              type="button"
              onClick={() => setPlacedOrder(null)}
              aria-label="Close order confirmation"
              className="absolute right-5 top-5 grid size-8 place-items-center text-[#666] transition-colors hover:text-black"
            >
              <FiX className="size-6" aria-hidden="true" />
            </button>

            <div className="mx-auto flex h-[235px] max-w-[320px] items-center justify-center">
              <div className="relative grid size-[190px] place-items-center rounded-full bg-[#f7f7f7]">
                <div className="absolute left-[-10px] top-8 grid size-16 place-items-center rounded-full bg-[#0866c2] text-white shadow-md">
                  <FiCheck className="size-8 stroke-[3]" aria-hidden="true" />
                </div>
                <div className="grid size-[142px] place-items-center rounded-2xl bg-[#ffac00] text-white shadow-[0_12px_0_#d98f00]">
                  <FiPackage className="size-[92px] stroke-[1.25]" aria-hidden="true" />
                </div>
                <span className="absolute bottom-[-1px] right-[-17px] grid size-14 place-items-center rounded-full border-[5px] border-white bg-[#0866c2] text-white">
                  <FiCheck className="size-6 stroke-[3]" aria-hidden="true" />
                </span>
              </div>
            </div>

            <h2
              id="order-success-title"
              className="mt-1 text-[26px] font-semibold leading-tight text-[#323232] sm:text-[28px]"
            >
              {placedOrder.status === "Awaiting Payment" ? "Payment Pending" : "Your Order Is Placed!"}
            </h2>
            <p
              id="order-success-description"
              className="mx-auto mt-3 max-w-[480px] text-base leading-7 text-[#666] sm:text-lg"
            >
              {placedOrder.status === "Awaiting Payment"
                ? "Your order is saved. Check My Account for its payment status."
                : "You can follow your order from My Account."}
            </p>
            <p className="mt-2 text-sm text-[#777]">
              Order {placedOrder.id} · {formatPrice(placedOrder.total)}
            </p>

            <Link
              to="/myaccount?tab=Orders"
              onClick={() => setPlacedOrder(null)}
              className="mt-7 flex min-h-[60px] w-full items-center justify-center rounded-[10px] bg-[#ffac00] px-4 py-3 text-lg font-semibold text-white transition-colors hover:bg-[#ec9d00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffac00]"
            >
              View My Orders
            </Link>
            <Link
              to="/"
              onClick={() => setPlacedOrder(null)}
              className="mt-3 flex min-h-[60px] w-full items-center justify-center rounded-[10px] border border-[#d8d8d8] bg-white px-4 py-3 text-lg font-medium text-[#0866c2] transition-colors hover:bg-[#f7faff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0866c2]"
            >
              Back to Homepage
            </Link>
          </section>
        </div>
      )}
    </>
  )
}

export default Checkout
