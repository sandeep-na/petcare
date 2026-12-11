import { useState } from "react"
import { FiTrash2 } from "react-icons/fi"
import { Link, useNavigate } from "react-router-dom"
import Newsletter from "../common/Newsletter"
import ServiceBenefits from "../common/ServiceBenefits"
import { useCart } from "../common/useCart"
import { getProductImageUrl, getApiErrorMessage } from "../../api"

const formatPrice = (price) => `$${Number(price).toFixed(2)}`

const Cart = () => {
  const navigate = useNavigate()
  const { cartItems, cartError, cartLoading, cartUpdating, updateQuantity, removeFromCart, quote, applyCoupon, refreshQuote, couponCode: appliedCode } = useCart()
  const [couponCode, setCouponCode] = useState(appliedCode)
  const [couponMessage, setCouponMessage] = useState("")
  const [applyingCoupon, setApplyingCoupon] = useState(false)

  const { subtotal, discount, shipping, total } = quote ?? {}
  const applyCartCoupon = async (event) => {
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

  return (
    <>
      <main className="mx-auto w-full max-w-[1256px] px-4 py-8 sm:py-10">
        <h1 className="mb-6 text-2xl font-semibold text-[#323232]">Cart</h1>

        {cartError && (
          <p className="mb-4 rounded bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
            {cartError}
          </p>
        )}

      {cartLoading ? (
        <p className="py-8 text-center" role="status">Loading your cart…</p>
      ) : cartError && cartItems.length === 0 ? (
        <button type="button" onClick={refreshQuote} disabled={cartUpdating} className="rounded border px-4 py-2 text-sm">Retry loading cart</button>
      ) : cartItems.length === 0 ? (
        <section className="rounded-md border border-dashed border-[#ddd] px-5 py-14 text-center">
          <h2 className="text-xl font-semibold text-[#323232]">
            Your cart is empty
          </h2>
          <p className="mt-2 text-sm text-[#777]">
            Add a few items and they will show up here.
          </p>
          <Link
            to="/shop"
            className="mt-5 inline-flex rounded bg-[#ffac00] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#ec9d00]"
          >
            Continue Shopping
          </Link>
        </section>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:gap-8">
          <section aria-label="Cart items" className="min-w-0">
            <div className="hidden grid-cols-[minmax(0,1fr)_74px_116px_86px] gap-3 px-3 pb-3 text-sm font-medium text-[#555] sm:grid">
              <span>Product</span>
              <span>Price</span>
              <span>Quantity</span>
              <span className="text-right">Subtotal</span>
            </div>

            <ul className="divide-y divide-[#e5e5e5] border-y border-[#e5e5e5]">
              {cartItems.map(({ product, quantity }) => (
                <li
                  key={product.id}
                  className="grid grid-cols-1 items-center gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_74px_116px_86px] sm:px-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <button
                      type="button"
                      disabled={cartUpdating}
                      onClick={() => removeFromCart(product.id)}
                      aria-label={`Remove ${product.name} from cart`}
                      className="shrink-0 p-1 text-[#ff716b] transition-colors hover:text-red-700 focus-visible:outline-2 focus-visible:outline-[#ff716b]"
                    >
                      <FiTrash2 aria-hidden="true" />
                    </button>
                    <Link
                      to={`/detail/${encodeURIComponent(product.id)}`}
                      className="flex size-16 shrink-0 items-center justify-center rounded border border-[#e5e5e5] bg-white p-2 transition hover:border-[#0866c2] sm:size-[74px]"
                    >
                      {product.image ? (
                        <img
                          src={getProductImageUrl(product.image)}
                          alt=""
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <span className="text-3xl" aria-hidden="true">
                          {product.visual} {product.package}
                        </span>
                      )}
                    </Link>
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#888] sm:hidden">
                        {product.category}
                      </p>
                      <Link
                        to={`/detail/${encodeURIComponent(product.id)}`}
                        className="line-clamp-2 text-sm leading-snug text-[#555] hover:text-[#0866c2]"
                      >
                        {product.name}
                      </Link>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pl-[78px] text-sm font-semibold text-[#555] sm:block sm:p-0">
                    <span className="text-xs font-normal text-[#888] sm:hidden">
                      Price
                    </span>
                    {product.stock === 0 ? "Unavailable" : formatPrice(product.price)}
                  </div>

                  <div className="flex items-center justify-between pl-[78px] sm:justify-start sm:p-0">
                    <span className="text-xs text-[#888] sm:hidden">Quantity</span>
                    <div className="flex items-center rounded border border-[#ddd]">
                      <button
                        type="button"
                        aria-label={`Decrease ${product.name} quantity`}
                        disabled={cartUpdating}
                        onClick={() => product.stock === 0 ? removeFromCart(product.id) : updateQuantity(product.id, quantity - 1)}
                        className="px-2.5 py-1.5 text-[#777] hover:text-[#0866c2]"
                      >
                        −
                      </button>
                      <span className="min-w-7 text-center text-sm" aria-live="polite">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase ${product.name} quantity`}
                        disabled={cartUpdating || quantity >= Math.min(product.stock ?? 99, 99)}
                        onClick={() => updateQuantity(product.id, quantity + 1)}
                        className="px-2.5 py-1.5 text-[#777] hover:text-[#0866c2]"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pl-[78px] text-sm font-semibold text-[#0866c2] sm:block sm:p-0 sm:text-right">
                    <span className="text-xs font-normal text-[#888] sm:hidden">
                      Subtotal
                    </span>
                    {product.stock === 0 ? "—" : formatPrice(Number(product.price) * quantity)}
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <form onSubmit={applyCartCoupon} className="flex w-full max-w-sm">
                <label className="sr-only" htmlFor="cart-coupon">
                  Coupon code
                </label>
                <input
                  id="cart-coupon"
                  value={couponCode}
                  onChange={(event) => {
                    setCouponCode(event.target.value)
                    setCouponMessage("")
                  }}
                  placeholder="Coupon Code"
                  className="min-w-0 flex-1 rounded-l border border-[#ddd] px-3 py-2 text-sm outline-none focus:border-[#ffac00]"
                />
                <button
                  type="submit"
                  disabled={applyingCoupon || cartUpdating}
                  className="rounded-r bg-[#ffac00] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#ec9d00] sm:text-sm"
                >
                  Apply Coupon
                </button>
              </form>
              <button
                type="button"
                onClick={refreshQuote}
                className="rounded bg-[#ffac00] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#ec9d00] sm:text-sm"
              >
                Refresh Cart
              </button>
            </div>
            {couponMessage && (
              <p className="mt-2 text-sm text-[#666]" role="status">
                {couponMessage}
              </p>
            )}

          </section>

          <aside className="rounded-md bg-[#f7f7f7] p-4 sm:p-5">
            <h2 className="border-b border-[#ddd] pb-3 text-base font-semibold text-[#444]">
              Cart Totals
            </h2>
            <dl className="space-y-3 py-4 text-sm">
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
              <div className="border-t border-[#ddd] pt-3">
                <div className="flex justify-between gap-3">
                  <dt>Shipping</dt>
                  <dd className="text-right">{quote ? formatPrice(shipping) : "—"}</dd>
                </div>
                <p className="mt-2 text-right text-xs text-[#888]">
                  Flat rate per order.
                </p>
              </div>
            </dl>

            <div className="flex justify-between gap-3 py-4 text-base font-semibold">
              <span>Total</span>
              <span className="text-[#0866c2]">{quote ? formatPrice(total) : "—"}</span>
            </div>
            <button
              type="button"
              disabled={!quote}
              onClick={() => navigate("/checkout")}
              className="w-full rounded bg-[#ffac00] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#ec9d00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffac00] disabled:opacity-50"
            >
              Proceed To Checkout
            </button>
          </aside>
        </div>
      )}
      </main>
      <ServiceBenefits />
      <Newsletter />
    </>
  )
}

export default Cart
