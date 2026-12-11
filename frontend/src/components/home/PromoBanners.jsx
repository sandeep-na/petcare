import PromoBannerCard from "../common/PromoBannerCard"
import { promoBanners } from "../common/Helper"

const PromoBanners = () => {
  return (
    <section className="w-full py-8 sm:py-12">
      <div className="mx-auto grid w-full max-w-[1256px] grid-cols-2 gap-2 px-3 sm:gap-5 sm:px-4 lg:gap-6">
        {promoBanners.map((banner) => (
          <PromoBannerCard key={banner.id} banner={banner} />
        ))}
      </div>
    </section>
  )
}

export default PromoBanners
