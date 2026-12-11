import { useCatalog } from "../common/catalogContext"
import { petCategoryCollections } from "../common/Helper"
import PetCategoryProductSection from "./PetCategoryProductSection"

const PetToysAndAccessories = () => {
  const { products } = useCatalog()
  return (
    <>
      {petCategoryCollections.map((collection) => (
        <PetCategoryProductSection
          key={collection.id}
          collection={collection}
          products={products.filter((product) => product.collection === collection.id)}
        />
      ))}
    </>
  )
}

export default PetToysAndAccessories
