import { useEffect, useRef, useState } from "react"
import { accountApi, getApiErrorMessage, storeApi } from "../../api"
import { CartContext } from "./CartStore"
import useAuth from "./useAuth"

const CART_STORAGE_KEY = "petcare-cart"
const EMPTY_CART = { items: [], couponCode: "" }
const toItemData = (items) => items.map(({ product, quantity }) => ({ productId: String(product.id), quantity }))

const loadGuestCart = () => {
  try {
    const stored = JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) ?? "null")
    const items = Array.isArray(stored) ? stored : stored?.items
    if (!Array.isArray(items) || !items.length) return EMPTY_CART
    const products = new Map()
    for (const item of items) {
      if (item?.product?.id == null || !Number.isInteger(item.quantity) || item.quantity < 1) continue
      const id = String(item.product.id)
      if (!products.has(id) && products.size < 30) {
        products.set(id, { ...item, quantity: Math.min(item.quantity, 99) })
      }
    }
    return {
      items: [...products.values()],
      couponCode: typeof stored.couponCode === "string" ? stored.couponCode : "",
      mergeId: stored.mergeId ?? crypto.randomUUID(),
    }
  } catch {
    return EMPTY_CART
  }
}

const readSavedCart = async (guestCart, accountId) => {
  if (!guestCart.items.length) return (await accountApi.cart()).data.cart
  const getMerged = async (couponCode) => (await accountApi.changeCart({
    action: "merge", requestId: guestCart.mergeId, accountId, items: toItemData(guestCart.items), couponCode,
  })).data.cart

  try {
    return await getMerged(guestCart.couponCode)
  } catch (error) {
    // Older carts can contain a promotion that is no longer active.
    if (error.response?.status !== 400 || !guestCart.couponCode) throw error
    return getMerged("")
  }
}

const clearMergedGuest = (merged, guestRef, setGuestCart) => {
  if (!merged.items.length || guestRef.current !== merged) return
  guestRef.current = EMPTY_CART
  setGuestCart(EMPTY_CART)
  try {
    localStorage.removeItem(CART_STORAGE_KEY)
  } catch {
    // The signed-in cart is already stored on the server.
  }
}

export const CartProvider = ({ children }) => {
  const { user, isLoading: authLoading } = useAuth()
  const userId = user?.id
  const [guestCart, setGuestCart] = useState(loadGuestCart)
  const guestRef = useRef(guestCart)
  const syncRef = useRef(null)
  const [remote, setRemote] = useState(null)
  const [writes, setWrites] = useState(0)
  const [storageError, setStorageError] = useState("")
  const [updatedQuote, setUpdatedQuote] = useState(null)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    if (!userId || authLoading) return
    const sync = { userId, active: true }
    syncRef.current = sync
    const guest = guestRef.current
    sync.queue = readSavedCart(guest, userId)
      .then((cart) => {
        if (!sync.active) return
        setRemote({ userId, cart, error: "" })
        clearMergedGuest(guest, guestRef, setGuestCart)
      })
      .catch((error) => {
        if (sync.active) setRemote({ userId, error: getApiErrorMessage(error, "Your saved cart could not be loaded.") })
      })
    return () => { sync.active = false }
  }, [authLoading, userId])

  const account = remote?.userId === userId ? remote : null
  const cart = userId ? account?.cart ?? EMPTY_CART : guestCart
  const cartLoading = authLoading || Boolean(userId && !account)
  const itemData = toItemData(cart.items)
  const quoteKey = JSON.stringify({ items: itemData, couponCode: cart.couponCode })

  useEffect(() => {
    if (!cart.items.length || cartLoading) return
    const controller = new AbortController()
    storeApi.quote(JSON.parse(quoteKey), { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setUpdatedQuote({ quoteKey, revision, data, error: "" })
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setUpdatedQuote({ quoteKey, revision, error: getApiErrorMessage(error, "Your cart total could not be updated.") })
        }
      })
    return () => controller.abort()
  }, [cart.items.length, cartLoading, quoteKey, revision])

  const quoteResult = updatedQuote?.quoteKey === quoteKey && updatedQuote.revision === revision ? updatedQuote : null
  const quote = writes === 0 && cart.items.length ? quoteResult?.data : null

  const commitGuestCart = (nextCart) => {
    const saved = { ...nextCart, mergeId: crypto.randomUUID() }
    guestRef.current = saved
    setGuestCart(saved)
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(saved))
      setStorageError("")
    } catch {
      setStorageError("Your cart could not be saved in this browser.")
    }
  }

  const runRemote = (request) => {
    const sync = syncRef.current
    if (!sync?.active || sync.userId !== userId) return Promise.reject(new Error("Your cart is unavailable."))
    setWrites((count) => count + 1)
    const task = sync.queue.then(async () => {
      if (!sync.active) throw new Error("Your session changed.")
      const { data } = await request()
      if (sync.active) setRemote({ userId, cart: data.cart, error: "" })
      return data.cart
    })
    sync.queue = task.catch(() => {})
    return task.catch((error) => {
      if (sync.active) {
        const message = getApiErrorMessage(error, "Your cart could not be updated.")
        setRemote((previous) => ({ ...(previous?.userId === userId ? previous : {}), userId, error: message }))
      }
      throw error
    }).finally(() => setWrites((count) => count - 1))
  }

  const remoteChange = (change) => runRemote(() => accountApi.changeCart({
    ...change, accountId: userId, requestId: crypto.randomUUID(),
  }))

  const refreshQuote = () => {
    setRevision((current) => current + 1)
    if (userId) {
      return runRemote(async () => {
        const guest = guestRef.current
        const cart = await readSavedCart(guest, userId)
        if (syncRef.current?.active && syncRef.current.userId === userId) {
          clearMergedGuest(guest, guestRef, setGuestCart)
        }
        return { data: { cart } }
      }).catch(() => null)
    }
    return Promise.resolve(null)
  }

  const addToCart = async (product, quantity = 1) => {
    if (cartLoading || (userId && !account?.cart)) return false
    const limit = Math.min(product.stock ?? 99, 99)
    if (!limit) return false
    const requested = Math.min(limit, Math.max(1, Math.floor(Number(quantity) || 1)))
    if (userId) {
      return remoteChange({ action: "add", productId: String(product.id), quantity: requested })
        .then(() => true, () => false)
    }

    const current = guestRef.current
    const items = [...current.items]
    const index = items.findIndex((item) => String(item.product.id) === String(product.id))
    if (index === -1 && items.length >= 30) {
      setStorageError("A cart can contain up to 30 different products.")
      return false
    }
    const existingQuantity = index === -1 ? 0 : items[index].quantity
    const item = { product, quantity: Math.min(limit, existingQuantity + requested) }
    if (index === -1) items.push(item)
    else items[index] = item
    commitGuestCart({ ...current, items })
    return true
  }

  const removeFromCart = (productId) => {
    if (userId) {
      void remoteChange({ action: "remove", productId: String(productId) }).catch(() => {})
      return
    }
    const current = guestRef.current
    commitGuestCart({ ...current, items: current.items.filter((item) => String(item.product.id) !== String(productId)) })
  }

  const updateQuantity = (productId, quantity) => {
    const safeQuantity = Math.floor(Number(quantity))
    if (!Number.isFinite(safeQuantity)) return
    if (safeQuantity < 1) return removeFromCart(productId)

    const product = (quote?.items ?? cart.items).find(({ product }) => String(product.id) === String(productId))?.product
    const limit = Math.min(product?.stock ?? 99, 99)
    if (!limit) return
    const nextQuantity = Math.min(safeQuantity, limit)
    if (userId) {
      void remoteChange({ action: "quantity", productId: String(productId), quantity: nextQuantity }).catch(() => {})
      return
    }

    const current = guestRef.current
    commitGuestCart({
      ...current,
      items: current.items.map((item) => String(item.product.id) === String(productId)
        ? { ...item, quantity: nextQuantity }
        : item),
    })
  }

  const applyCoupon = async (couponCode) => {
    if (userId) return (await remoteChange({ action: "coupon", couponCode })).couponCode

    const items = toItemData(guestRef.current.items)
    const { data } = await storeApi.quote({ items, couponCode })
    commitGuestCart({ ...guestRef.current, couponCode: data.couponCode })
    return data.couponCode
  }

  return (
    <CartContext.Provider value={{
      cartItems: quote?.items ?? cart.items,
      itemData,
      itemCount: cart.items.reduce((total, item) => total + item.quantity, 0),
      cartError: userId ? account?.error || quoteResult?.error : storageError || quoteResult?.error,
      cartLoading,
      cartUpdating: writes > 0,
      cartVersion: userId ? account?.cart?.version : undefined,
      quote,
      couponCode: cart.couponCode,
      applyCoupon,
      refreshQuote,
      addToCart,
      updateQuantity,
      removeFromCart,
    }}>
      {children}
    </CartContext.Provider>
  )
}
