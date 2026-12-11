const ADDRESS_STORAGE_KEY = "petcare-account-addresses"

const EMPTY_ADDRESS_BOOK = {
  billing: null,
  shipping: null,
}

export const readAddressBook = () => {
  const savedAddressBook = window.localStorage.getItem(ADDRESS_STORAGE_KEY)
  if (!savedAddressBook) return EMPTY_ADDRESS_BOOK

  const parsedAddressBook = JSON.parse(savedAddressBook)
  if (
    !parsedAddressBook ||
    typeof parsedAddressBook !== "object" ||
    Array.isArray(parsedAddressBook)
  ) {
    throw new Error("Saved address data is invalid.")
  }

  return {
    billing: parsedAddressBook.billing ?? null,
    shipping: parsedAddressBook.shipping ?? null,
  }
}

export const writeAddressBook = (addressBook) => {
  window.localStorage.setItem(ADDRESS_STORAGE_KEY, JSON.stringify(addressBook))
}

export const EMPTY_ADDRESS = {
  firstName: "",
  lastName: "",
  country: "",
  address1: "",
  address2: "",
  city: "",
  state: "",
  postalCode: "",
  phone: "",
  email: "",
}
