import { useContext } from "react"
import { WishlistContext } from "./WishlistStore"

export const useWishlist = () => {
  const wishlist = useContext(WishlistContext)
  if (!wishlist) {
    throw new Error("useWishlist must be used within a WishlistProvider.")
  }
  return wishlist
}
