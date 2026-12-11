import { useEffect, useRef, useState } from "react"
import { accountApi, getApiErrorMessage } from "../../api"
import useAuth from "./useAuth"
import { WishlistContext } from "./WishlistStore"

const EMPTY_STATE = { userId: null, ids: [], error: "" }

export const WishlistProvider = ({ children }) => {
  const { user, isLoading } = useAuth()
  const userId = user?.id
  const [state, setState] = useState(EMPTY_STATE)
  const pending = useRef(new Set())

  useEffect(() => {
    if (isLoading || !userId) return
    let active = true
    accountApi.get()
      .then(({ data }) => {
        if (active) setState({ userId, ids: (data.wishlist ?? []).map(String), error: "" })
      })
      .catch((error) => {
        if (active) setState({ userId, ids: [], error: getApiErrorMessage(error, "Your wishlist could not be loaded.") })
      })
    return () => { active = false }
  }, [isLoading, userId])

  const current = state.userId === userId ? state : EMPTY_STATE
  const changeItem = async (productId, add) => {
    const id = String(productId)
    const key = `${userId}:${id}`
    if (!userId || state.userId !== userId || pending.current.has(key)) return
    pending.current.add(key)
    try {
      await accountApi.wishlistItem(id, add)
      setState((previous) => previous.userId !== userId ? previous : {
        userId,
        ids: add ? [...new Set([...previous.ids, id])] : previous.ids.filter((item) => item !== id),
        error: "",
      })
    } catch (error) {
      setState((previous) => previous.userId !== userId ? previous : {
        ...previous, error: getApiErrorMessage(error, "Your wishlist could not be updated."),
      })
    } finally {
      pending.current.delete(key)
    }
  }

  return (
    <WishlistContext.Provider value={{
      wishlistIds: current.ids,
      wishlistError: current.error,
      wishlistLoading: Boolean(userId && state.userId !== userId),
      toggleWishlist: (id) => void changeItem(id, !current.ids.includes(String(id))),
      removeFromWishlist: (id) => void changeItem(id, false),
    }}>
      {children}
    </WishlistContext.Provider>
  )
}
