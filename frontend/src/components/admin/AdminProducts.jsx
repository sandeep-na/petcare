import { useRef, useState } from "react"
import { FiImage, FiSearch } from "react-icons/fi"
import { getApiErrorMessage, getProductImageUrl, storeApi } from "../../api"
import { petCategoryCollections, petFoodCollections, shopCategories } from "../common/Helper"

const EMPTY_PRODUCT = { id: "", name: "", category: "", brand: "", price: "", stock: 0, image: "", galleryImages: [], description: "", collection: "", badge: "", active: true }
const COLLECTIONS = [
  { id: "best-sellers", title: "Best Seller Products" },
  { id: "taste-it-love-it", title: "Taste It, Love It" },
  ...petFoodCollections,
  ...petCategoryCollections,
]
const FILTERS = [
  ["all", "All products"], ["active", "Visible"], ["hidden", "Removed"],
  ["low", "Low stock (1–5)"], ["out", "Out of stock"],
]
const MAX_STOCK = 1000000
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"]
const MAX_GALLERY_IMAGES = 3
const isSupportedImage = (file) => IMAGE_TYPES.includes(file.type) && file.size <= 2 * 1024 * 1024
const controlStyle = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0866c2]"
const inputStyle = `mt-1 w-full ${controlStyle}`
const buttonStyle = "rounded-lg bg-[#0866c2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0754a0] disabled:opacity-50"
const secondaryStyle = "rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"

const isLowStock = ({ stock }) => stock > 0 && stock <= 5
const matchesAvailability = (product, filter) => ({
  all: true, active: product.active, hidden: !product.active, low: product.active && isLowStock(product),
  out: product.active && product.stock === 0,
})[filter]

const readImage = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(reader.result)
  reader.onerror = () => reject(reader.error)
  reader.readAsDataURL(file)
})

function ProductImage({ src, preview = false }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={`grid shrink-0 place-items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-slate-500 ${preview ? "size-24" : "size-14"}`}>
      {src && !failed
        ? <img src={src} alt={preview ? "Product image preview" : ""} onError={() => setFailed(true)} className="h-full w-full object-contain" />
        : <FiImage size={preview ? 24 : 20} aria-hidden="true" />}
    </div>
  )
}

export default function AdminProducts({ products, onChange, onReload }) {
  const [draft, setDraft] = useState(EMPTY_PRODUCT)
  const [upload, setUpload] = useState(null)
  const [galleryUrl, setGalleryUrl] = useState("")
  const [search, setSearch] = useState("")
  const [availability, setAvailability] = useState("all")
  const [removeId, setRemoveId] = useState("")
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)
  const editor = useRef(null)

  const editing = Boolean(draft.updatedAt)
  const image = upload?.data || getProductImageUrl(draft.image)
  const galleryFull = draft.galleryImages.length >= MAX_GALLERY_IMAGES
  const categories = [...new Set([...shopCategories, ...(products ?? []).map(({ category }) => category)])].sort()
  const query = search.trim().toLowerCase()
  const filtered = products?.filter((product) =>
    matchesAvailability(product, availability) &&
    [product.name, product.id, product.category, product.brand].some((value) => value?.toLowerCase().includes(query)),
  )

  const changeDraft = (key, value) => setDraft((current) => ({ ...current, [key]: value }))
  const resetDraft = () => {
    setDraft(EMPTY_PRODUCT)
    setUpload(null)
    setGalleryUrl("")
  }
  const startEditing = (product) => {
    setDraft({ ...EMPTY_PRODUCT, ...product })
    setUpload(null)
    setGalleryUrl("")
    setNotice(null)
    editor.current?.scrollIntoView({ block: "start" })
  }

  const run = async (action, fallback) => {
    setBusy(true)
    setNotice(null)
    try {
      await action()
    } catch (error) {
      setNotice({ error: true, text: getApiErrorMessage(error, fallback) })
      if (error.response?.status === 409) onReload()
    } finally {
      setBusy(false)
    }
  }

  const chooseImage = (event) => {
    const file = event.target.files[0]
    event.target.value = ""
    if (!file) return
    if (!isSupportedImage(file)) {
      setNotice({ error: true, text: "Choose a JPG, PNG or WebP image up to 2 MB." })
      return
    }
    void run(async () => setUpload({ data: await readImage(file), name: file.name }), "Could not read this image.")
  }

  const chooseGalleryImages = (event) => {
    const files = Array.from(event.target.files)
    event.target.value = ""
    if (!files.length) return
    if (files.length + draft.galleryImages.length > MAX_GALLERY_IMAGES) {
      setNotice({ error: true, text: "Choose up to three additional product images." })
      return
    }
    if (!files.every(isSupportedImage)) {
      setNotice({ error: true, text: "Choose JPG, PNG or WebP images up to 2 MB each." })
      return
    }
    void run(async () => {
      const entries = await Promise.all(files.map(readImage))
      changeDraft("galleryImages", [...new Set([...draft.galleryImages, ...entries])])
    }, "Could not read these images.")
  }

  const addGalleryUrl = () => {
    const url = galleryUrl.trim()
    if (!url || galleryFull) return
    if (!/^(\/[^/\\\s]|https:\/\/[^\\\s])[^\\\s]*$/i.test(url)) {
      setNotice({ error: true, text: "Use a local image path or an HTTPS image URL." })
      return
    }
    changeDraft("galleryImages", [...new Set([...draft.galleryImages, url])])
    setGalleryUrl("")
    setNotice(null)
  }

  const saveProduct = (event) => {
    event.preventDefault()
    const product = { ...draft, stock: Number(draft.stock), ...(upload && { imageUpload: upload.data }) }
    void run(async () => {
      if (editing) await storeApi.updateProduct(product)
      else await storeApi.createProduct(product)
      resetDraft()
      setNotice({ text: editing ? "Product updated." : "Product added." })
      onChange()
    }, "Could not save this product.")
  }

  const updateInventory = (product, change, text) => {
    void run(async () => {
      const { data } = await storeApi.updateProductInventory(product.id, { ...change, updatedAt: product.updatedAt })
      setDraft((current) => current.id === product.id && current.updatedAt === product.updatedAt
        ? { ...current, ...change, updatedAt: data.product.updatedAt }
        : current)
      setRemoveId("")
      setNotice({ text })
      onChange()
    }, "Could not update this product.")
  }

  const saveStock = (event, product) => {
    event.preventDefault()
    const stock = Number(new FormData(event.currentTarget).get("stock"))
    if (stock === product.stock) return
    updateInventory(product, { stock }, `Stock updated for ${product.name}.`)
  }

  return (
    <div className="mt-6">
      {notice && (
        <p role={notice.error ? "alert" : "status"} className={`mb-4 rounded-lg px-4 py-3 text-sm ${notice.error ? "bg-rose-50 text-rose-800" : "bg-emerald-50 text-emerald-800"}`}>
          {notice.text}
        </p>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <form ref={editor} onSubmit={saveProduct} className="scroll-mt-6 rounded-xl border border-slate-200 p-4 sm:p-5">
          <h2 className="mb-4 text-xl font-semibold">{editing ? "Edit Product" : "Add Product"}</h2>
          <fieldset disabled={busy} className="grid min-w-0 gap-3 disabled:opacity-60">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">
                SKU
                <input required readOnly={editing} maxLength={80} pattern="[A-Za-z0-9][A-Za-z0-9\-]*" className={inputStyle} value={draft.id} onChange={(event) => changeDraft("id", event.target.value)} />
              </label>
              <label className="text-sm font-medium">
                Product name
                <input required maxLength={200} className={inputStyle} value={draft.name} onChange={(event) => changeDraft("name", event.target.value)} />
              </label>
              <label className="text-sm font-medium">
                Category
                <input required maxLength={80} list="product-categories" className={inputStyle} value={draft.category} onChange={(event) => changeDraft("category", event.target.value)} />
                <datalist id="product-categories">{categories.map((item) => <option key={item} value={item} />)}</datalist>
              </label>
              <label className="text-sm font-medium">
                Brand
                <input maxLength={80} className={inputStyle} value={draft.brand} onChange={(event) => changeDraft("brand", event.target.value)} />
              </label>
              <label className="text-sm font-medium">
                Price in USD
                <input required type="number" min="0.01" max="10000" step="0.01" className={inputStyle} value={draft.price} onChange={(event) => changeDraft("price", event.target.value)} />
              </label>
              <label className="text-sm font-medium">
                Units in stock
                <input required type="number" min="0" max={MAX_STOCK} step="1" className={inputStyle} value={draft.stock} onChange={(event) => changeDraft("stock", event.target.value)} />
              </label>
              <label className="text-sm font-medium">
                Homepage collection
                <select className={inputStyle} value={draft.collection} onChange={(event) => changeDraft("collection", event.target.value)}>
                  <option value="">Shop only</option>
                  {COLLECTIONS.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
                  {draft.collection && !COLLECTIONS.some(({ id }) => id === draft.collection) && <option value={draft.collection}>{draft.collection}</option>}
                </select>
              </label>
              <label className="text-sm font-medium">
                Product badge
                <input maxLength={20} className={inputStyle} value={draft.badge} onChange={(event) => changeDraft("badge", event.target.value)} />
              </label>
            </div>
            <label className="text-sm font-medium">
              Description
              <textarea rows={3} maxLength={2000} className={inputStyle} value={draft.description} onChange={(event) => changeDraft("description", event.target.value)} />
            </label>
            <div className="grid gap-3 rounded-lg border border-slate-200 p-3">
              <div className="flex flex-wrap items-start gap-3">
                <ProductImage key={image} src={image} preview />
                <div className="min-w-0 flex-1">
                  <label className="block text-sm font-medium">
                    Upload cover image
                    <input
                      type="file"
                      accept={IMAGE_TYPES.join(",")}
                      onChange={chooseImage}
                      className="mt-1 block w-full text-sm file:mr-2 file:cursor-pointer file:rounded-md file:border-0 file:bg-blue-50 file:px-2 file:py-1.5 file:font-medium file:text-[#0754a0]"
                    />
                  </label>
                  <p className="mt-1 text-xs text-slate-600">JPG, PNG or WebP, up to 2 MB</p>
                  {upload && <p className="mt-1 break-all text-xs text-slate-700">{upload.name}</p>}
                </div>
              </div>
              <label className="text-sm font-medium">
                Cover image URL
                <input
                  className={inputStyle}
                  value={draft.image.startsWith("/store/products/") ? "" : draft.image}
                  placeholder="https://"
                  maxLength={500}
                  onChange={(event) => { setUpload(null); changeDraft("image", event.target.value) }}
                />
              </label>
              {image && <button type="button" className="justify-self-start text-sm text-rose-700 hover:underline" onClick={() => { setUpload(null); changeDraft("image", "") }}>Remove image</button>}
            </div>
            <section aria-labelledby="gallery-editor-title" className="grid gap-3 rounded-lg border border-slate-200 p-3">
              <div>
                <h3 id="gallery-editor-title" className="text-sm font-semibold">Additional product photos</h3>
                <p className="mt-1 text-xs text-slate-600">Up to 3 JPG, PNG or WebP images, 2 MB each</p>
              </div>
              {draft.galleryImages.length > 0 && (
                <ul className="flex flex-wrap gap-3">
                  {draft.galleryImages.map((src, index) => (
                    <li key={src} className="grid justify-items-center gap-1">
                      <ProductImage src={getProductImageUrl(src)} />
                      <button type="button" aria-label={`Remove additional photo ${index + 1}`} className="text-xs text-rose-700 hover:underline" onClick={() => changeDraft("galleryImages", draft.galleryImages.filter((_, position) => position !== index))}>
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {!galleryFull && (
                <>
                  <label className="block text-sm font-medium">
                    Upload additional photos
                    <input type="file" multiple accept={IMAGE_TYPES.join(",")} onChange={chooseGalleryImages} className="mt-1 block w-full text-sm file:mr-2 file:cursor-pointer file:rounded-md file:border-0 file:bg-blue-50 file:px-2 file:py-1.5 file:font-medium file:text-[#0754a0]" />
                  </label>
                  <div className="flex items-end gap-2">
                    <label className="min-w-0 flex-1 text-sm font-medium">
                      Additional photo URL
                      <input
                        className={inputStyle}
                        value={galleryUrl}
                        maxLength={500}
                        placeholder="https://"
                        onChange={(event) => setGalleryUrl(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault()
                            addGalleryUrl()
                          }
                        }}
                      />
                    </label>
                    <button type="button" className={secondaryStyle} disabled={!galleryUrl.trim()} onClick={addGalleryUrl}>Add</button>
                  </div>
                </>
              )}
            </section>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={draft.active} onChange={(event) => changeDraft("active", event.target.checked)} />
              Visible in the shop
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" className={buttonStyle}>{editing ? "Save changes" : "Add product"}</button>
              <button type="button" onClick={resetDraft} className={secondaryStyle}>{editing ? "Cancel edit" : "Clear form"}</button>
            </div>
          </fieldset>
        </form>

        {products && (
          <section aria-labelledby="inventory-title" className="min-w-0 rounded-xl border border-slate-200">
            <div className="border-b border-slate-200 p-4 sm:p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="inventory-title" className="text-xl font-semibold">Inventory</h2>
                <p className="text-sm text-slate-600">{filtered.length} of {products.length} products</p>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                <label className="relative block">
                  <span className="sr-only">Search products</span>
                  <FiSearch aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input type="search" placeholder="Search name, SKU or category" value={search} onChange={(event) => setSearch(event.target.value)} className={`${controlStyle} w-full pl-9`} />
                </label>
                <select aria-label="Filter products" className={`${controlStyle} w-full`} value={availability} onChange={(event) => setAvailability(event.target.value)}>
                  {FILTERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
            </div>

            {filtered.length === 0 && <p className="p-5 text-sm text-slate-600">{products.length ? "No matching products." : "No products yet."}</p>}
            <ul className="divide-y divide-slate-200">
              {filtered.map((product) => {
                const src = getProductImageUrl(product.image)
                const stockStatus = product.stock === 0 ? "Out of stock" : isLowStock(product) ? "Low stock" : "In stock"
                return (
                  <li key={product.id} className="p-4 sm:px-5">
                    <div className="flex items-start gap-3">
                      <ProductImage key={src} src={src} />
                      <div className="min-w-0 flex-1">
                        <h3 className="break-words text-sm font-semibold">{product.name}</h3>
                        <p className="mt-0.5 break-words text-xs text-slate-600">{product.id} · {product.category} · ${product.price}</p>
                        <p className="mt-1 text-xs text-slate-700">{product.active ? "Visible" : "Removed"} · {stockStatus}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <form key={product.updatedAt} onSubmit={(event) => saveStock(event, product)} className="flex flex-wrap items-center gap-2">
                        <label className="flex items-center gap-2 text-xs font-medium">
                          Stock
                          <input name="stock" aria-label={`Stock for ${product.name}`} required type="number" min="0" max={MAX_STOCK} step="1" disabled={busy} defaultValue={product.stock} className={`${controlStyle} w-20`} />
                        </label>
                        <button type="submit" disabled={busy} className={secondaryStyle}>Save stock</button>
                      </form>
                      <div className="flex flex-wrap items-center gap-2">
                        <button type="button" disabled={busy} onClick={() => startEditing(product)} className={secondaryStyle}>Edit</button>
                        {product.active ? (
                          <button type="button" disabled={busy} aria-expanded={removeId === product.id} onClick={() => setRemoveId(removeId === product.id ? "" : product.id)} className="rounded-lg px-2 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50">Remove</button>
                        ) : (
                          <button type="button" disabled={busy} onClick={() => updateInventory(product, { active: true }, `${product.name} restored.`)} className={secondaryStyle}>Restore</button>
                        )}
                      </div>
                    </div>
                    {removeId === product.id && (
                      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-900">
                        <p className="basis-full">Remove {product.name} from the shop?</p>
                        <button type="button" disabled={busy} onClick={() => updateInventory(product, { active: false }, `${product.name} removed from the shop.`)} className="rounded-lg bg-rose-700 px-3 py-2 font-semibold text-white disabled:opacity-50">Confirm removal</button>
                        <button type="button" disabled={busy} onClick={() => setRemoveId("")} className="px-2 py-2 hover:underline">Cancel</button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}
