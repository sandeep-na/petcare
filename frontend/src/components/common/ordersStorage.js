const ORDERS_STORAGE_KEY = "petcare-orders"

export const readOrders = () => {
  const savedOrders = window.localStorage.getItem(ORDERS_STORAGE_KEY)
  if (!savedOrders) return []

  const orders = JSON.parse(savedOrders)
  if (
    !Array.isArray(orders) ||
    orders.some(
      (order) =>
        !order ||
        typeof order.id !== "string" ||
        !["In Progress", "Delivered", "Cancelled"].includes(order.status) ||
        !Array.isArray(order.items) ||
        !Number.isFinite(order.total) ||
        !Number.isFinite(Date.parse(order.createdAt)),
    )
  ) {
    throw new Error("Saved order history is invalid.")
  }

  return orders
}

export const writeOrders = (orders) => {
  window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders))
}
