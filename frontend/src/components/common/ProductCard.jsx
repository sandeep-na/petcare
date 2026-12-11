import { getProductImageUrl } from "../../api"
import { FiHeart, FiShoppingCart } from "react-icons/fi"
import { Link } from "react-router-dom"
import { useCart } from "./useCart"
import { useWishlist } from "./useWishlist"
import useAuth from "./useAuth"

const ProductCard = ({ product, layout = "grid", compact = false }) => {
  const { addToCart, cartLoading } = useCart()
  const { user } = useAuth()
  const { wishlistIds, wishlistLoading, wishlistError, toggleWishlist } = useWishlist()
  const isWishlisted = wishlistIds.includes(String(product.id))
  const isList = layout === "list"

  return (
    <article className={`group min-w-0 rounded-md border border-[#e5e5e5] p-2 transition duration-300 hover:-translate-y-1 hover:border-[#ffac00]/60 hover:shadow-lg sm:p-3 ${isList ? "flex flex-col gap-3 sm:flex-row" : ""}`}>
      <div className={`relative flex items-center justify-center rounded bg-[#fafafa] ${isList ? "aspect-[4/3] w-full sm:aspect-square sm:w-44 sm:shrink-0" : compact ? "aspect-[4/3] w-full" : "aspect-square w-full sm:aspect-[4/3]"}`}>
        <Link
          to={`/detail/${encodeURIComponent(product.id)}`}
          aria-label={`View ${product.name} details`}
          className="flex h-full w-full items-center justify-center"
        >
          {product.image ? (
            <img
              src={getProductImageUrl(product.image)}
              alt={product.name}
              className={`h-full w-full object-contain transition-transform duration-300 group-hover:scale-105 ${compact ? "p-1.5 sm:p-3" : "p-2 sm:p-4"}`}
            />
          ) : (
            <div className="text-center transition-transform duration-300 group-hover:scale-105" aria-hidden="true">
              <span className="block text-4xl sm:text-6xl">{product.visual}</span>
              <span className="mt-1 block text-5xl leading-none sm:text-6xl">{product.package}</span>
            </div>
          )}
        </Link>
        {product.badge && (
          <span className="absolute left-2 top-2 rounded-full bg-[#ffac00] px-3 py-1 text-xs font-semibold text-white">
            {product.badge}
          </span>
        )}
        {user ? (
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={isWishlisted}
          disabled={wishlistLoading}
          title={wishlistError || undefined}
          className={`absolute right-1.5 top-1.5 grid size-8 place-items-center rounded-full transition duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffac00] sm:right-2 sm:top-2 sm:size-10 ${
            isWishlisted
              ? "bg-rose-50 text-rose-500"
              : "bg-white text-[#999] hover:bg-rose-50 hover:text-rose-500"
          }`}
        >
          <FiHeart className={isWishlisted ? "fill-current" : ""} />
        </button>
        ) : (
          <Link to="/login" aria-label="Sign in to add to wishlist" className="absolute right-1.5 top-1.5 grid size-8 place-items-center rounded-full bg-white text-[#777] sm:right-2 sm:top-2 sm:size-10">
            <FiHeart aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className={`min-w-0 ${isList ? "flex flex-1 flex-col justify-center" : "pt-2 sm:pt-3"}`}>
      <p className="text-[11px] font-medium text-[#888] sm:text-xs">{product.category}</p>
        <Link
          to={`/detail/${encodeURIComponent(product.id)}`}
          className="mt-1 block line-clamp-2 text-xs font-medium leading-snug text-[#323232] hover:text-[#0866c2] sm:text-sm"
        >
          {product.name}
        </Link>
        <div className="mt-1 flex items-center gap-0.5 text-sm sm:mt-2 sm:text-base" aria-label={`${product.rating} out of 5 stars`}>
          {Array.from({ length: 5 }, (_, index) => (
            <span
              key={index}
              className={index < product.rating ? "text-[#ffac00]" : "text-[#e5e5e5]"}
              aria-hidden="true"
            >
              ★
            </span>
          ))}
        </div>
        <div className="mt-2 flex items-center justify-between gap-1 sm:mt-3 sm:gap-2">
          <p className="text-sm font-semibold text-[#323232] sm:text-lg">${product.price}</p>
          {product.stock === 0 ? <span className="text-xs text-[#777]">Out of stock</span> : (
          <button
            type="button"
            disabled={cartLoading}
            onClick={() => void addToCart(product)}
            aria-label={`Add ${product.name} to cart`}
            className="grid size-8 shrink-0 place-items-center rounded-full bg-[#f5f5f5] text-[#777] transition duration-200 hover:scale-105 hover:bg-[#ffac00] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffac00] sm:size-10"
          >
            <FiShoppingCart className="size-4 sm:size-[18px]" aria-hidden="true" />
          </button>
          )}
        </div>
      </div>
    </article>
  )
}

export default ProductCard
