import { useRef } from "react"
import { FiChevronLeft, FiChevronRight } from "react-icons/fi"
import { Grid } from "swiper/modules"
import { Swiper, SwiperSlide } from "swiper/react"
import "swiper/css"
import "swiper/css/grid"
import ProductCard from "../common/ProductCard"
import EmptyCollection from "./EmptyCollection"

const PetCategoryProductSection = ({ collection, products }) => {
  const swiperRef = useRef(null)

  return (
    <section className="w-full py-8 sm:py-10">
      <div className="mx-auto w-full max-w-[1256px] px-4">
        <div className="mb-4 flex items-center justify-between gap-3 sm:mb-6 sm:gap-4">
          <h2 className="min-w-0 text-lg font-semibold leading-tight text-[#323232] sm:text-xl lg:text-2xl">
            {collection.title}
          </h2>
          {products.length > 0 && (
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                aria-label={`Previous ${collection.title} products`}
                onClick={() => swiperRef.current?.slidePrev()}
                className="flex size-9 items-center justify-center rounded-full border border-[#0866c2] text-[#0866c2] transition-colors hover:bg-[#0866c2] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0866c2] sm:size-11"
              >
                <FiChevronLeft className="size-[18px] sm:size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Next ${collection.title} products`}
                onClick={() => swiperRef.current?.slideNext()}
                className="flex size-9 items-center justify-center rounded-full bg-[#0866c2] text-white transition-colors hover:bg-[#0754a0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0866c2] sm:size-11"
              >
                <FiChevronRight className="size-[18px] sm:size-5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
        {products.length ? (
          <Swiper
            modules={[Grid]}
            onSwiper={(swiper) => {
              swiperRef.current = swiper
            }}
            slidesPerView={2}
            slidesPerGroup={2}
            spaceBetween={12}
            rewind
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
            {products.map((product) => (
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

export default PetCategoryProductSection
