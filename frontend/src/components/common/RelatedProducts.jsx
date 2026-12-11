import { useRef } from "react"
import { FiChevronLeft, FiChevronRight } from "react-icons/fi"
import { Swiper, SwiperSlide } from "swiper/react"
import "swiper/css"
import ProductCard from "./ProductCard"
import { useCatalog } from "./catalogContext"

const RelatedProducts = ({ product }) => {
  const swiperRef = useRef(null)
  const { products: productCatalog } = useCatalog()
  const relatedProducts = productCatalog.filter(
    (item) =>
      item.id !== product.id &&
      item.category.toLowerCase() === product.category.toLowerCase(),
  )

  if (relatedProducts.length === 0) {
    return null
  }

  return (
    <section className="w-full py-8 sm:py-12">
      <div className="mx-auto w-full max-w-[1256px]">
        <div className="mb-5 flex items-center justify-between gap-4 sm:mb-6">
          <h2 className="text-xl font-semibold text-[#323232] sm:text-2xl">
            Related Products
          </h2>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              aria-label="Previous related products"
              onClick={() => swiperRef.current?.slidePrev()}
              disabled={relatedProducts.length <= 4}
              className="flex size-9 items-center justify-center rounded-full border border-[#0866c2] text-[#0866c2] transition-colors hover:bg-[#0866c2] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0866c2] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FiChevronLeft aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next related products"
              onClick={() => swiperRef.current?.slideNext()}
              disabled={relatedProducts.length <= 4}
              className="flex size-9 items-center justify-center rounded-full bg-[#0866c2] text-white transition-colors hover:bg-[#0754a0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0866c2] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FiChevronRight aria-hidden="true" />
            </button>
          </div>
        </div>
        <Swiper
          onSwiper={(swiper) => {
            swiperRef.current = swiper
          }}
          slidesPerView={2}
          slidesPerGroup={2}
          spaceBetween={12}
          loop={relatedProducts.length > 4}
          breakpoints={{
            640: {
              slidesPerView: 3,
              slidesPerGroup: 3,
              spaceBetween: 16,
            },
            1024: {
              slidesPerView: 4,
              slidesPerGroup: 4,
              spaceBetween: 20,
            },
          }}
          className="!overflow-hidden"
        >
          {relatedProducts.map((relatedProduct) => (
            <SwiperSlide key={relatedProduct.id} className="!h-auto">
              <ProductCard product={relatedProduct} />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  )
}

export default RelatedProducts
