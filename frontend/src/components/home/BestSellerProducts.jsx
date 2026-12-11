import { useRef } from "react"
import { FiChevronLeft, FiChevronRight } from "react-icons/fi"
import { Grid } from "swiper/modules"
import { Swiper, SwiperSlide } from "swiper/react"
import "swiper/css"
import "swiper/css/grid"
import "swiper/css/navigation"
import ProductCard from "../common/ProductCard"
import EmptyCollection from "./EmptyCollection"
import { useCatalog } from "../common/catalogContext"

const BestSellerProducts = () => {
  const swiperRef = useRef(null)
  const { products } = useCatalog()
  const bestSellerProducts = products.filter((product) => product.collection === "best-sellers")

  return (
    <section className="w-full py-0 sm:py-14">
      <div className="mx-auto w-full max-w-[1256px] px-4">
        <div className="mb-5 flex items-center justify-between gap-3 sm:mb-8 sm:gap-4">
          <h2 className="min-w-0 text-[18px] font-semibold leading-tight text-[#323232] sm:text-2xl lg:text-3xl">
            Best Seller Products
          </h2>
          {bestSellerProducts.length > 0 && (
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                aria-label="Previous products"
                onClick={() => swiperRef.current?.slidePrev()}
                className="flex size-9 items-center justify-center rounded-full border border-[#0866c2] text-[#0866c2] transition-colors hover:bg-[#0866c2] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0866c2] sm:size-11"
              >
                <FiChevronLeft className="size-[18px] sm:size-[22px]" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next products"
                onClick={() => swiperRef.current?.slideNext()}
                className="flex size-9 items-center justify-center rounded-full bg-[#0866c2] text-white transition-colors hover:bg-[#0754a0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0866c2] sm:size-11"
              >
                <FiChevronRight className="size-[18px] sm:size-[22px]" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
        {bestSellerProducts.length ? (
          <Swiper
            modules={[Grid]}
            onSwiper={(swiper) => {
              swiperRef.current = swiper
            }}
            grid={{ rows: 2, fill: "row" }}
            slidesPerView={2}
            slidesPerGroup={2}
            spaceBetween={12}
            rewind
            breakpoints={{
              640: {
                slidesPerView: 2,
                slidesPerGroup: 2,
                spaceBetween: 20,
              },
              1024: {
                slidesPerView: 4,
                slidesPerGroup: 4,
                grid: { rows: 2, fill: "row" },
                spaceBetween: 20,
              },
            }}
            className="-mt-2 !overflow-hidden !pt-2"
          >
            {bestSellerProducts.map((product) => (
              <SwiperSlide key={product.id} className="!h-auto">
                <ProductCard product={product} compact />
              </SwiperSlide>
            ))}
          </Swiper>
        ) : (
          <EmptyCollection />
        )}
      </div>
    </section>
  )
}

export default BestSellerProducts
