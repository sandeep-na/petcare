import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { useCatalog } from "../common/catalogContext"
import RelatedProducts from "../common/RelatedProducts"
import ServiceBenefits from "../common/ServiceBenefits"
import Newsletter from "../common/Newsletter"
import ProductReviews from "../common/ProductReviews"
import { useCart } from "../common/useCart"
import ProductGallery from "./ProductGallery"

const Detaill = () => {
  const { productId } = useParams()
  const { products: productCatalog, loading, error, refresh } = useCatalog()
  const navigate = useNavigate()
  const { addToCart, cartLoading } = useCart()
  const product = productCatalog.find(
    (item) => String(item.id) === productId,
  )
  const [quantity, setQuantity] = useState(1)
  const [actionMessage, setActionMessage] = useState("")

  if (loading || error) {
    return (
      <main className="mx-auto max-w-5xl p-8 text-center">
        <p role={error ? "alert" : "status"}>{error || "Loading product…"}</p>
        {error && <button type="button" className="mt-4 underline" onClick={refresh}>Try again</button>}
      </main>
    )
  }

  if (!product) {
    return (
      <main className="mx-auto w-full max-w-[1256px] px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold text-[#323232]">
          Product not found
        </h1>
        <p className="mt-2 text-[#777]">
          This product may have been removed or the link is invalid.
        </p>
        <Link
          to="/shop"
          className="mt-5 inline-flex rounded bg-[#0866c2] px-5 py-2.5 text-white hover:bg-[#0754a0]"
        >
          Back to shop
        </Link>
      </main>
    )
  }

  const handleAddToCart = async () => {
    if (!await addToCart(product, quantity)) {
      setActionMessage("Could not add this quantity to your cart.")
      return
    }
    setActionMessage(`${quantity} item${quantity > 1 ? "s" : ""} added to cart.`)
  }

  const handleBuyNow = async () => {
    if (await addToCart(product, quantity)) navigate("/cart")
    else setActionMessage("Could not add this quantity to your cart.")
  }

  const description =
    product.description ||
    `${product.name} is listed in our ${product.category} collection.`

  return (
    <>
      <main className="mx-auto w-full max-w-[1256px] px-4 pb-12">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 border-b border-[#e5e5e5] py-4 text-xs text-[#777] sm:text-sm"
      >
        <Link to="/" className="hover:text-[#0866c2]">Homepage</Link>
        <span aria-hidden="true">›</span>
        <Link to="/" className="hover:text-[#0866c2]">Shop</Link>
        <span aria-hidden="true">›</span>
        <span>{product.category}</span>
        <span aria-hidden="true">›</span>
        <span className="text-[#0866c2]">{product.name}</span>
      </nav>

      <section className="grid grid-cols-1 gap-8 py-8 md:grid-cols-2 md:gap-10 lg:gap-12">
        <div className="min-w-0">
          <ProductGallery key={product.id} product={product} />
          {product.badge && (
            <span className="mt-3 inline-flex rounded-full bg-[#ffac00] px-4 py-1.5 text-sm font-semibold text-white">
              {product.badge}
            </span>
          )}
        </div>

        <div>
          <p className="text-sm text-[#777]">{product.category}</p>
          <h1 className="mt-1 text-2xl font-semibold leading-snug text-[#323232] sm:text-3xl">
            {product.name}
          </h1>
          <div
            className="mt-3 flex items-center gap-1"
            aria-label={`${product.rating} out of 5 stars`}
          >
            {Array.from({ length: 5 }, (_, index) => (
              <span
                key={index}
                className={index < product.rating ? "text-[#ffac00]" : "text-[#e5e5e5]"}
                aria-hidden="true"
              >
                ★
              </span>
            ))}
            <span className="ml-2 text-sm text-[#777]">
              {product.rating} / 5
            </span>
          </div>
          <p className="mt-4 text-2xl font-semibold text-[#0866c2]">
            ${product.price}
          </p>
          <p className="mt-1 text-xs text-[#999]">(Price shown as listed)</p>
          <p className="mt-5 text-sm leading-relaxed text-[#666]">
            {description}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-b border-[#e5e5e5] pb-6">
            <div className="flex items-center rounded border border-[#ddd]">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
                onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                className="px-3 py-2 text-[#555] hover:text-[#0866c2] disabled:cursor-not-allowed disabled:opacity-40"
              >
                −
              </button>
              <span className="min-w-8 text-center text-sm" aria-live="polite">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={quantity >= Math.min(product.stock, 99)}
                onClick={() => setQuantity((current) => current + 1)}
                className="px-3 py-2 text-[#555] hover:text-[#0866c2]"
              >
                +
              </button>
            </div>
            <button
              type="button"
              disabled={!product.stock || cartLoading}
              onClick={handleBuyNow}
              className="rounded bg-[#ffac00] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#ec9d00]"
            >
              Buy Now
            </button>
            <button
              type="button"
              disabled={!product.stock || cartLoading}
              onClick={handleAddToCart}
              className="rounded bg-[#ffac00] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#ec9d00]"
            >
              {product.stock ? "Add To Cart" : "Out of Stock"}
            </button>
          </div>
          {actionMessage && (
            <p className="mt-3 text-sm text-[#777]" role="status">
              {actionMessage}
            </p>
          )}

          <dl className="mt-5 space-y-2 text-sm">
            <div className="flex gap-2">
              <dt className="font-semibold text-[#323232]">Product ID:</dt>
              <dd className="text-[#666]">{product.id}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="font-semibold text-[#323232]">Category:</dt>
              <dd className="text-[#666]">{product.category}</dd>
            </div>
            {product.brand && (
              <div className="flex gap-2">
                <dt className="font-semibold text-[#323232]">Brand:</dt>
                <dd className="text-[#666]">{product.brand}</dd>
              </div>
            )}
          </dl>
        </div>
      </section>

      <ProductReviews key={product.id} product={product} />
      </main>
      <RelatedProducts product={product} />
      <ServiceBenefits />
      <Newsletter />
    </>
  )
}

export default Detaill
