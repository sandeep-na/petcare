import { useEffect, useId, useMemo, useState } from "react"
import { FiPackage, FiSearch } from "react-icons/fi"
import { Link, useNavigate } from "react-router-dom"
import { getProductImageUrl } from "../../api"
import { useCatalog } from "./catalogContext"
import { getSearchableProduct, matchesProductSearch } from "./catalogSearch"

const MAX_SUGGESTIONS = 6
const detailPath = (product) => `/detail/${encodeURIComponent(product.id)}`

export default function HeaderSearch({ mobile = false, onDismiss }) {
  const navigate = useNavigate()
  const { products, loading, error } = useCatalog()
  const listId = useId()
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const search = query.trim()
  const normalized = search.toLowerCase()
  const catalog = useMemo(() => products.map(getSearchableProduct), [products])
  const matches = normalized
    ? catalog.filter((product) => matchesProductSearch(product, normalized)).slice(0, MAX_SUGGESTIONS)
    : []
  const showSuggestions = open && Boolean(search)
  const activeProduct = showSuggestions ? matches[activeIndex] : undefined
  const optionId = (index) => `${listId}-${index}`
  const activeOptionId = activeProduct ? optionId(activeIndex) : undefined
  const resultsPath = search ? `/shop?q=${encodeURIComponent(search)}` : "/shop"

  useEffect(() => {
    if (activeOptionId) document.getElementById(activeOptionId)?.scrollIntoView({ block: "nearest" })
  }, [activeOptionId])

  const closeSuggestions = () => {
    setOpen(false)
    setActiveIndex(-1)
  }

  const finishSearch = () => {
    closeSuggestions()
    onDismiss?.()
  }

  const submitSearch = (event) => {
    event.preventDefault()
    navigate(activeProduct ? detailPath(activeProduct) : resultsPath)
    finishSearch()
  }

  const handleKeyDown = (event) => {
    if (event.nativeEvent.isComposing) return

    if (event.key === "Escape") {
      if (showSuggestions) {
        event.preventDefault()
        closeSuggestions()
      } else if (mobile) {
        event.preventDefault()
        onDismiss?.()
      }
      return
    }

    if (!matches.length || !["ArrowDown", "ArrowUp"].includes(event.key)) return
    event.preventDefault()
    setOpen(true)
    setActiveIndex((index) => {
      if (event.key === "ArrowDown") return (index + 1) % matches.length
      return index <= 0 ? matches.length - 1 : index - 1
    })
  }

  return (
    <div
      className={mobile
        ? "fixed inset-x-3 top-[64px] z-50 sm:hidden"
        : "relative z-40 w-full min-w-0 max-w-[772px] flex-[1_1_600px] max-[640px]:hidden"}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) closeSuggestions()
      }}
    >
      <form
        role="search"
        onSubmit={submitSearch}
        className={mobile
          ? "flex h-11 items-center gap-2 rounded-lg border border-[#ddd] bg-white px-3 text-[#777] shadow-lg"
          : "flex h-[46px] items-center gap-3 rounded-full border border-[#d5d5d5] bg-white px-[19px] text-[#999] transition-[border-color,box-shadow] duration-200 focus-within:border-[#ffad12] focus-within:shadow-[0_0_0_3px_rgb(255_173_18_/_12%)]"}
      >
        <button type="submit" aria-label="Submit search" className="grid shrink-0 place-items-center">
          <FiSearch className="size-5 stroke-[1.5]" aria-hidden="true" />
        </button>
        <input
          autoFocus={mobile}
          type="search"
          name="search"
          aria-label="Search products"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showSuggestions}
          aria-controls={showSuggestions ? listId : undefined}
          aria-activedescendant={activeOptionId}
          autoComplete="off"
          placeholder={mobile ? "Search products..." : "Search here..."}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen(true)
            setActiveIndex(-1)
          }}
          onKeyDown={handleKeyDown}
          className={`h-full min-w-0 flex-1 bg-transparent text-[#323232] outline-none placeholder:text-[#999] ${mobile ? "text-sm" : "text-base"}`}
        />
      </form>

      {showSuggestions && (
        <div className="absolute inset-x-0 top-full mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
          <ul id={listId} role="listbox" aria-label="Product suggestions" className="max-h-[min(48dvh,21rem)] overflow-y-auto overscroll-contain p-1">
            {matches.map((product, index) => (
              <li key={product.id} role="presentation">
                <Link
                  id={optionId(index)}
                  role="option"
                  aria-selected={index === activeIndex}
                  tabIndex={-1}
                  to={detailPath(product)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={finishSearch}
                  className="flex min-h-14 items-center gap-3 rounded-lg px-2 py-1.5 text-left no-underline hover:bg-[#f2f7fd] aria-selected:bg-[#eaf3ff]"
                >
                  <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-md bg-[#f7f7f7] text-[#777]" aria-hidden="true">
                    {product.image ? (
                      <img src={getProductImageUrl(product.image)} alt="" className="h-full w-full object-contain" />
                    ) : product.visual || <FiPackage className="size-5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-[#323232]">{product.name}</span>
                    <span className="block truncate text-xs text-[#666]">{product.shopCategory}</span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-[#323232] sm:text-sm">${product.price}</span>
                </Link>
              </li>
            ))}
          </ul>
          {matches.length ? (
            <Link
              to={resultsPath}
              onClick={finishSearch}
              className="block border-t border-slate-100 p-3 text-center text-sm font-semibold text-[#0866c2] hover:bg-[#f2f7fd] focus-visible:bg-[#f2f7fd]"
            >
              View all results
            </Link>
          ) : (
            <p role="status" className="px-4 pb-3 text-sm text-[#666]">
              {error ? "Product suggestions unavailable." : loading ? "Loading products…" : "No products found."}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
