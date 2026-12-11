import { useState } from "react"
import { FiImage } from "react-icons/fi"
import { getProductImageUrl } from "../../api"

function ProductPhoto({ src, alt = "", thumbnail = false }) {
  const [failed, setFailed] = useState(false)

  if (failed) return <FiImage className="size-8 text-slate-400" role={alt ? "img" : undefined} aria-label={alt ? `${alt} unavailable` : undefined} />

  return (
    <img
      src={src}
      alt={alt}
      loading={thumbnail ? "lazy" : undefined}
      onError={() => setFailed(true)}
      className="h-full w-full min-w-0 object-contain"
    />
  )
}

export default function ProductGallery({ product }) {
  const [selection, setSelection] = useState(null)
  const images = [...new Set([product.image, ...(product.galleryImages ?? [])].filter(Boolean))]
  const selected = images.includes(selection) ? selection : images[0]
  const selectedIndex = images.indexOf(selected)

  return (
    <section aria-label="Product images" className="min-w-0">
      <div className="relative aspect-[7/6] overflow-hidden rounded-lg border border-[#dedede] bg-white">
        <div className="absolute inset-4 flex items-center justify-center sm:inset-6">
          {selected ? (
            <ProductPhoto key={selected} src={getProductImageUrl(selected)} alt={`${product.name}, photo ${selectedIndex + 1} of ${images.length}`} />
          ) : (
            <div className="text-center" aria-label={product.name}>
              <span className="block text-8xl sm:text-9xl">{product.visual}</span>
              <span className="mt-3 block text-8xl leading-none">{product.package}</span>
            </div>
          )}
        </div>
      </div>

      {images.length > 1 && (
        <div className="mt-3 flex gap-2 sm:mt-5 sm:gap-4" role="group" aria-label="Choose a product photo">
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              aria-label={`Show photo ${index + 1} of ${images.length}`}
              aria-pressed={image === selected}
              onClick={() => setSelection(image)}
              className="relative aspect-[3/2] min-w-0 max-w-[33%] flex-1 cursor-pointer overflow-hidden rounded-lg border border-[#dedede] bg-white transition-colors hover:border-[#0866c2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0866c2] aria-pressed:border-[#0866c2]"
            >
              <span className="absolute inset-1.5 flex items-center justify-center sm:inset-2">
                <ProductPhoto src={getProductImageUrl(image)} thumbnail />
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
