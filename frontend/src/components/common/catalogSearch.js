const getBrand = (product) => {
  if (product.brand) return product.brand
  const name = product.name.toLowerCase()

  if (name.includes("monge")) return "Monge"
  if (name.includes("simba")) return "Simba"
  if (name.includes("le chat")) return "Le Chat"
  if (name.includes("purina")) return "Purina"
  return "PetCare"
}

const getShopCategory = (product) => {
  if (product.category === "Pet Toy") return "Pet Toys"
  if (
    product.category === "Dry Food" &&
    (product.brand === "Monge" || product.name.toLowerCase().includes("monge"))
  ) {
    return "Dog Food"
  }
  return product.category
}

const getFlavour = (product) => {
  const name = product.name.toLowerCase()
  const flavours = ["chicken", "beef", "rice", "salmon", "turkey", "fish"]
  const matchedFlavour = flavours.find((flavour) => name.includes(flavour))

  return matchedFlavour
    ? matchedFlavour.charAt(0).toUpperCase() + matchedFlavour.slice(1)
    : "Other"
}

export const getSearchableProduct = (product) => ({
  ...product,
  shopCategory: getShopCategory(product),
  shopBrand: getBrand(product),
  flavour: getFlavour(product),
})

export const matchesProductSearch = (product, query) =>
  `${product.name} ${product.shopCategory} ${product.shopBrand} ${product.flavour}`
    .toLowerCase()
    .includes(query)
