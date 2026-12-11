import Hero from "./Hero"
import TopCategories from "./TopCategories"
import BestSellerProducts from "./BestSellerProducts"
import PromoBanners from "./PromoBanners"
import TasteItLoveIt from "./TasteItLoveIt"
import PetFoodCollections from "./PetFoodCollections"
import PetToysAndAccessories from "./PetToysAndAccessories"
import ServiceBenefits from "../common/ServiceBenefits"
import Newsletter from "../common/Newsletter"
import { useCatalog } from "../common/catalogContext"

const Home = () => {
  const { error, refresh } = useCatalog()

  return (
    <main>
      <Hero />
      <TopCategories />
      {error && (
        <div className="mx-auto mb-6 flex w-full max-w-[1256px] flex-wrap items-center gap-x-4 gap-y-2 px-4">
          <p role="alert" className="text-sm text-[#555]">{error}</p>
          <button type="button" onClick={refresh} className="text-sm font-semibold text-[#0866c2] underline">
            Try again
          </button>
        </div>
      )}
      <BestSellerProducts />
      <PromoBanners />
      <TasteItLoveIt />
      <PetFoodCollections />
      <PetToysAndAccessories />
      <ServiceBenefits />
      <Newsletter />
    </main>
  )
}

export default Home
