import { useCatalog } from "../common/catalogContext"

const EmptyCollection = () => {
  const { loading, error } = useCatalog()
  if (error) return null

  return (
    <p className="py-3 text-sm text-[#555]">
      {loading ? "Loading products…" : "No products in this collection yet."}
    </p>
  )
}

export default EmptyCollection
