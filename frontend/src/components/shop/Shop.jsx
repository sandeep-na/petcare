import { useMemo, useState } from "react"
import { FiGrid, FiList, FiSearch } from "react-icons/fi"
import { useSearchParams } from "react-router-dom"
import ProductCard from "../common/ProductCard"
import Dropdown from "../common/Dropdown"
import { useCatalog } from "../common/catalogContext"
import { shopCategories } from "../common/Helper"

const PAGE_SIZE = 12

const getBrand = (product) => {
  if (product.brand) return product.brand
  const name = product.name.toLowerCase()

  if (name.includes("monge")) return "Monge"
  if (name.includes("simba")) return "Simba"
  if (name.includes("le chat")) return "Le Chat"
  if (name.includes("purina")) return "Purina"
  return "PetCare"
}

const getShopCategory = (product) => {
  if (product.category === "Pet Toy") return "Pet Toys"
  if (
    product.category === "Dry Food" &&
    (product.brand === "Monge" || product.name.toLowerCase().includes("monge"))
  ) {
    return "Dog Food"
  }
  return product.category
}

const getFlavour = (product) => {
  const name = product.name.toLowerCase()
  const flavours = ["chicken", "beef", "rice", "salmon", "turkey", "fish"]
  const matchedFlavour = flavours.find((flavour) => name.includes(flavour))

  return matchedFlavour
    ? matchedFlavour.charAt(0).toUpperCase() + matchedFlavour.slice(1)
    : "Other"
}

const toSlug = (value) => value.toLowerCase().replaceAll(" ", "-")

const matchesShopCategory = (product, selectedCategory) => {
  const category = toSlug(product.shopCategory)
  if (category === selectedCategory) return true
  if (!category.includes("food")) return false
  if (selectedCategory === "pet-food") return true

  if (selectedCategory === "cat-food") {
    return category.startsWith("cat-") ||
      (category === "dry-food" && product.collection === "best-cat-food")
  }

  if (selectedCategory === "dog-food") {
    return category.startsWith("dog-") ||
      (category === "dry-food" && (
        product.collection === "best-dog-food" ||
        product.name.toLowerCase().startsWith("purina pro plan sport performance")
      ))
  }

  return false
}

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const { products: productCatalog, loading, error, refresh } = useCatalog()
  const requestedCategories = searchParams
    .getAll("category")
    .filter((category) => category !== "all")
  const search = searchParams.get("q") ?? ""
  const selectedCategories = requestedCategories
  const [selectedBrands, setSelectedBrands] = useState([])
  const [selectedFlavour, setSelectedFlavour] = useState("")
  const [minimumRating, setMinimumRating] = useState(0)
  const [minimumPrice, setMinimumPrice] = useState("")
  const [maximumPrice, setMaximumPrice] = useState("")
  const [saleOnly, setSaleOnly] = useState(false)
  const [sortBy, setSortBy] = useState("relevance")
  const [layout, setLayout] = useState("grid")
  const [page, setPage] = useState(1)

  const products = useMemo(
    () =>
      productCatalog.map((product) => ({
        ...product,
        shopCategory: getShopCategory(product),
        shopBrand: getBrand(product),
        flavour: getFlavour(product),
      })),
    [productCatalog],
  )

  const categories = useMemo(() => {
    return [...new Set([
      ...shopCategories,
      ...products.map((product) => product.shopCategory),
    ])]
  }, [products])

  const brands = useMemo(
    () => [...new Set(products.map((product) => product.shopBrand))].sort(),
    [products],
  )
  const flavours = useMemo(
    () => [...new Set(products.map((product) => product.flavour))].sort(),
    [products],
  )
  const flavourOptions = [
    { value: "", label: "Any Flavour" },
    ...flavours.map((flavour) => ({ value: flavour, label: flavour })),
  ]
  const sortOptions = [
    { value: "relevance", label: "Relevance" },
    { value: "price-low", label: "Price: Low to High" },
    { value: "price-high", label: "Price: High to Low" },
    { value: "name", label: "Name: A to Z" },
    { value: "rating", label: "Top Rated" },
  ]
  const minimumPriceOptions = [
    { value: "", label: "Min" },
    ...[0, 10, 20, 50, 100].map((price) => ({
      value: String(price),
      label: price === 0 ? "₹0" : `₹${price}`,
    })),
  ]
  const maximumPriceOptions = [25, 50, 100, 500, 1000, 2000].map((price) => ({
    value: String(price),
    label: `₹${price}`,
  }))
  const rangeMinimum = minimumPrice === "" ? 0 : Number(minimumPrice)
  const rangeMaximum = maximumPrice === "" ? 2000 : Number(maximumPrice)
  const minimumRangePercent = (rangeMinimum / 2000) * 100
  const maximumRangePercent = (rangeMaximum / 2000) * 100

  const updateMinimumPrice = (value) => {
    const nextMinimum = value === "" ? "" : Number(value)
    setMinimumPrice(value)
    if (nextMinimum !== "" && nextMinimum > rangeMaximum) {
      setMaximumPrice(String(nextMinimum))
    }
    setPage(1)
  }

  const updateMaximumPrice = (value) => {
    const nextMaximum = Number(value)
    setMaximumPrice(value)
    if (nextMaximum < rangeMinimum) {
      setMinimumPrice(value)
    }
    setPage(1)
  }

  const handleRangeMinimum = (value) => {
    const nextMinimum = Number(value)
    setMinimumPrice(nextMinimum === 0 ? "" : String(nextMinimum))
    if (nextMinimum > rangeMaximum) setMaximumPrice(String(nextMinimum))
    setPage(1)
  }

  const handleRangeMaximum = (value) => {
    const nextMaximum = Number(value)
    setMaximumPrice(nextMaximum === 2000 ? "" : String(nextMaximum))
    if (nextMaximum < rangeMinimum) {
      setMinimumPrice(String(nextMaximum))
    }
    setPage(1)
  }

  const filteredProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    const filtered = products.filter((product) => {
      const matchesSearch =
        !normalizedSearch ||
        `${product.name} ${product.shopCategory} ${product.shopBrand} ${product.flavour}`
          .toLowerCase()
          .includes(normalizedSearch)
      const matchesCategory =
        selectedCategories.length === 0 ||
        selectedCategories.some((category) => matchesShopCategory(product, category))
      const matchesBrand =
        selectedBrands.length === 0 || selectedBrands.includes(product.shopBrand)
      const price = Number(product.price)
      const matchesMinimumPrice =
        minimumPrice === "" || price >= Number(minimumPrice)
      const matchesMaximumPrice =
        maximumPrice === "" || price <= Number(maximumPrice)
      const matchesFlavour =
        !selectedFlavour || product.flavour === selectedFlavour
      const matchesRating = !minimumRating || product.rating >= minimumRating
      const matchesSale = !saleOnly || product.badge?.toLowerCase() === "sale"

      return (
        matchesSearch &&
        matchesCategory &&
        matchesBrand &&
        matchesMinimumPrice &&
        matchesMaximumPrice &&
        matchesFlavour &&
        matchesRating &&
        matchesSale
      )
    })

    switch (sortBy) {
      case "price-low":
        return filtered.sort((a, b) => Number(a.price) - Number(b.price))
      case "price-high":
        return filtered.sort((a, b) => Number(b.price) - Number(a.price))
      case "name":
        return filtered.sort((a, b) => a.name.localeCompare(b.name))
      case "rating":
        return filtered.sort((a, b) => b.rating - a.rating)
      default:
        return filtered
    }
  }, [
    products,
    search,
    selectedCategories,
    selectedBrands,
    minimumPrice,
    maximumPrice,
    selectedFlavour,
    minimumRating,
    saleOnly,
    sortBy,
  ])

  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageProducts = filteredProducts.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )
  const showingFrom = filteredProducts.length
    ? (currentPage - 1) * PAGE_SIZE + 1
    : 0
  const showingTo = Math.min(currentPage * PAGE_SIZE, filteredProducts.length)

  const updateCategories = (categorySlug) => {
    setPage(1)
    const next = selectedCategories.includes(categorySlug)
      ? selectedCategories.filter((category) => category !== categorySlug)
      : [...selectedCategories, categorySlug]
    setSearchParams((previous) => {
      const updated = new URLSearchParams(previous)
      updated.delete("category")
      next.forEach((category) => updated.append("category", category))
      return updated
    })
  }

  const updateBrands = (brand) => {
    setPage(1)
    setSelectedBrands((current) =>
      current.includes(brand)
        ? current.filter((selected) => selected !== brand)
        : [...current, brand],
    )
  }

  const resetFilters = () => {
    setSelectedBrands([])
    setSelectedFlavour("")
    setMinimumRating(0)
    setMinimumPrice("")
    setMaximumPrice("")
    setSaleOnly(false)
    setSortBy("relevance")
    setPage(1)
    setSearchParams((previous) => {
      const updated = new URLSearchParams(previous)
      updated.delete("category")
      updated.delete("q")
      return updated
    })
  }

  return (
    <main className="mx-auto w-full max-w-[1256px] px-4 py-8 sm:py-10">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8">
        <aside className="min-w-0">
          <h1 className="mb-4 text-xl font-semibold text-[#323232]">Filter</h1>

          <label className="flex items-center gap-2 rounded border border-[#ddd] px-3 py-2 text-[#999] focus-within:border-[#0866c2]">
            <FiSearch aria-hidden="true" />
            <span className="sr-only">Search products</span>
            <input
              type="search"
              value={search}
              onChange={(event) => {
                const value = event.target.value
                setSearchParams((previous) => {
                  const updated = new URLSearchParams(previous)
                  if (value) updated.set("q", value)
                  else updated.delete("q")
                  return updated
                }, { replace: true })
                setPage(1)
              }}
              placeholder="Search"
              className="w-full min-w-0 text-sm text-[#323232] outline-none"
            />
          </label>

          <fieldset className="mt-5 border-b border-[#e5e5e5] pb-5">
            <legend className="mb-2 text-sm font-medium text-[#323232]">
              Product Categories
            </legend>
            <div className="space-y-2">
              {categories.map((category) => {
                const categorySlug = toSlug(category)
                return (
                  <label
                    key={category}
                    className="flex cursor-pointer items-center gap-2 text-sm text-[#666] hover:text-[#0866c2]"
                  >
                    <input
                      type="checkbox"
                      checked={selectedCategories.includes(categorySlug)}
                      onChange={() => updateCategories(categorySlug)}
                      className="accent-[#0866c2]"
                    />
                    {category}
                  </label>
                )
              })}
            </div>
          </fieldset>

          <fieldset className="mt-5 border-b border-[#e5e5e5] pb-5">
            <legend className="mb-3 text-sm font-medium text-[#323232]">
              Filter by Price
            </legend>
            <div className="relative mx-2 mt-5 h-5">
              <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[#d9e5f5]" />
              <div
                className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-[#0866c2]"
                style={{
                  left: `${minimumRangePercent}%`,
                  right: `${100 - maximumRangePercent}%`,
                }}
              />
              <input
                aria-label="Minimum price range"
                type="range"
                min="0"
                max="2000"
                step="10"
                value={rangeMinimum}
                onChange={(event) => handleRangeMinimum(event.target.value)}
                className="price-range-thumb absolute inset-0 w-full"
              />
              <input
                aria-label="Maximum price range"
                type="range"
                min="0"
                max="2000"
                step="10"
                value={rangeMaximum}
                onChange={(event) => handleRangeMaximum(event.target.value)}
                className="price-range-thumb absolute inset-0 w-full"
              />
            </div>
            <p className="mt-3 text-sm font-medium text-[#0866c2]">
              Price: ₹{rangeMinimum}–₹{rangeMaximum}
            </p>
            <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <Dropdown
                label="Minimum price"
                value={minimumPrice}
                options={minimumPriceOptions}
                onChange={updateMinimumPrice}
              />
              <span className="text-sm text-[#777]">to</span>
              <Dropdown
                label="Maximum price"
                value={maximumPrice || "2000"}
                options={maximumPriceOptions}
                onChange={updateMaximumPrice}
              />
            </div>
          </fieldset>

          <fieldset className="mt-5 border-b border-[#e5e5e5] pb-5">
            <legend className="mb-2 text-sm font-medium text-[#323232]">
              Brands
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {brands.map((brand) => (
                <label
                  key={brand}
                  className="flex cursor-pointer items-center gap-2 rounded border border-[#eee] p-2 text-xs text-[#666] hover:border-[#0866c2]"
                >
                  <input
                    type="checkbox"
                    checked={selectedBrands.includes(brand)}
                    onChange={() => updateBrands(brand)}
                    className="accent-[#0866c2]"
                  />
                  <span className="truncate">{brand}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-5">
            <p className="mb-2 text-sm font-medium text-[#323232]">Flavour</p>
            <Dropdown
              label="Select flavour"
              value={selectedFlavour}
              options={flavourOptions}
              onChange={(value) => {
                setSelectedFlavour(value)
                setPage(1)
              }}
            />
          </div>

          <fieldset className="mt-5 border-y border-[#e5e5e5] py-4">
            <legend className="text-sm font-medium text-[#323232]">
              Minimum Rating
            </legend>
            <div className="mt-2 space-y-2">
              {[5, 4, 3, 2, 1].map((rating) => (
                <label
                  key={rating}
                  className="flex cursor-pointer items-center gap-2 text-sm text-[#666]"
                >
                  <input
                    type="radio"
                    name="rating"
                    checked={minimumRating === rating}
                    onChange={() => {
                      setMinimumRating(rating)
                      setPage(1)
                    }}
                    className="accent-[#0866c2]"
                  />
                  {rating} Star Rating & Up
                </label>
              ))}
              <label className="flex cursor-pointer items-center gap-2 text-sm text-[#666]">
                <input
                  type="radio"
                  name="rating"
                  checked={minimumRating === 0}
                  onChange={() => {
                    setMinimumRating(0)
                    setPage(1)
                  }}
                  className="accent-[#0866c2]"
                />
                Any Rating
              </label>
            </div>
          </fieldset>

          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 text-sm font-medium text-[#0866c2] hover:underline"
          >
            Clear all filters
          </button>
        </aside>

        <section className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Grid view"
                aria-pressed={layout === "grid"}
                onClick={() => setLayout("grid")}
                className={`rounded border p-2 ${layout === "grid" ? "border-[#0866c2] text-[#0866c2]" : "border-[#ddd] text-[#777]"}`}
              >
                <FiGrid aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="List view"
                aria-pressed={layout === "list"}
                onClick={() => setLayout("list")}
                className={`rounded border p-2 ${layout === "list" ? "border-[#0866c2] text-[#0866c2]" : "border-[#ddd] text-[#777]"}`}
              >
                <FiList aria-hidden="true" />
              </button>
              <Dropdown
                label="Sort products"
                value={sortBy}
                options={sortOptions}
                onChange={(value) => {
                  setSortBy(value)
                  setPage(1)
                }}
                className="w-40"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-[#666] sm:text-sm">
              <span>
                Showing {showingFrom}–{showingTo} of {filteredProducts.length} results
              </span>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={saleOnly}
                  onChange={(event) => {
                    setSaleOnly(event.target.checked)
                    setPage(1)
                  }}
                  className="accent-[#0866c2]"
                />
                Only products on sale
              </label>
            </div>
          </div>

          {loading ? (
            <p className="py-12 text-center" role="status">Loading products…</p>
          ) : error ? (
            <div className="py-12 text-center">
              <p role="alert">{error}</p>
              <button type="button" onClick={refresh} className="mt-3 text-[#0866c2] underline">Try again</button>
            </div>
          ) : pageProducts.length ? (
            <div
              className={
                layout === "grid"
                  ? "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
                  : "grid grid-cols-1 gap-4"
              }
            >
              {pageProducts.map((product) => (
                <ProductCard key={product.id} product={product} layout={layout} />
              ))}
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-[#ddd] px-5 py-14 text-center">
              <h2 className="text-lg font-semibold text-[#323232]">
                No products found
              </h2>
              <p className="mt-2 text-sm text-[#777]">
                Try changing your search or filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded bg-[#0866c2] px-4 py-2 text-sm text-white hover:bg-[#0754a0]"
              >
                Clear filters
              </button>
            </div>
          )}

          {filteredProducts.length > PAGE_SIZE && (
            <nav
              aria-label="Product pages"
              className="mt-8 flex flex-wrap items-center justify-center gap-2"
            >
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="rounded border border-[#ddd] px-3 py-2 text-sm hover:border-[#0866c2] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              {Array.from({ length: pageCount }, (_, index) => index + 1).map(
                (pageNumber) => (
                  <button
                    key={pageNumber}
                    type="button"
                    aria-current={currentPage === pageNumber ? "page" : undefined}
                    onClick={() => setPage(pageNumber)}
                    className={`min-w-9 rounded border px-3 py-2 text-sm ${
                      currentPage === pageNumber
                        ? "border-[#0866c2] bg-[#0866c2] text-white"
                        : "border-[#ddd] hover:border-[#0866c2]"
                    }`}
                  >
                    {pageNumber}
                  </button>
                ),
              )}
              <button
                type="button"
                disabled={currentPage === pageCount}
                onClick={() =>
                  setPage((current) => Math.min(pageCount, current + 1))
                }
                className="rounded border border-[#ddd] px-3 py-2 text-sm hover:border-[#0866c2] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </nav>
          )}
        </section>
      </div>
    </main>
  )
}

export default Shop
