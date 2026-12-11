import { Link } from "react-router-dom"
import { useCatalog } from "../common/catalogContext"
import ProductCard from "../common/ProductCard"
import { petFoodCollections } from "../common/Helper"
import EmptyCollection from "./EmptyCollection"

const PetFoodCollections = () => {
  const { products } = useCatalog()
  return (
    <section className="w-full bg-[#f5f5f5] py-8 sm:py-14">
      <div className="mx-auto grid w-full max-w-[1256px] grid-cols-1 gap-3 px-3 min-[760px]:grid-cols-2 sm:gap-5 sm:px-4 lg:gap-6">
        {petFoodCollections.map((collection) => {
          const collectionProducts = products
            .filter((product) => product.collection === collection.id)
            .slice(0, collection.previewLimit)

          return (
            <div
              key={collection.id}
              className="min-w-0 rounded-lg bg-white p-2 sm:p-3 lg:p-4"
            >
              <Link
                to={collection.href}
                className="mb-2 flex aspect-[3/1] items-center rounded-md bg-cover bg-center px-2 text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0866c2] sm:mb-3 sm:px-4 lg:mb-4 lg:aspect-[4/1] lg:px-5"
                style={{ backgroundImage: `url("${collection.bannerImage}")` }}
              >
                <span>
                  <span className="block text-[10px] font-semibold leading-tight sm:text-sm lg:text-lg">
                    {collection.title}
                  </span>
                  <span className="mt-0.5 block text-[9px] font-medium sm:mt-1 sm:text-xs lg:text-sm">
                    View All <span aria-hidden="true">→</span>
                  </span>
                </span>
              </Link>
              {collectionProducts.length ? (
                <div className="grid grid-cols-1 gap-2 min-[520px]:grid-cols-2 sm:gap-3 lg:gap-4">
                  {collectionProducts.map((product) => (
                    <ProductCard key={product.id} product={product} compact />
                  ))}
                </div>
              ) : (
                <EmptyCollection />
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default PetFoodCollections
