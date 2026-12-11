import axios from "axios"

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:6600",
  withCredentials: true,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
  timeout: 15000,
})

export const userApi = {
  requestRegistrationCode: (email) => api.post("/user/registration/request", { email }),
  verifyRegistration: (verification) => api.post("/user/registration/verify", verification),
  resendRegistrationCode: (verificationId) => api.post("/user/registration/resend", { verificationId }),
  login: (credentials) => api.post("/user/loginUser", credentials),
  currentUser: () => api.get("/user/me"),
  logout: () => api.post("/user/logoutUser"),
  requestReset: (email) => api.post("/user/password-reset/request", { email }),
  resetPassword: (token, password) => api.post("/user/password-reset/complete", { token, password }),
}

export const accountApi = {
  get: () => api.get("/user/account"),
  cart: () => api.get("/user/cart"),
  changeCart: (change) => api.patch("/user/cart", change),
  updateProfile: (profile) => api.put("/user/profile", profile),
  updateAddress: (type, address) => api.put("/user/addresses", { type, address }),
  wishlistItem: (productId, add) => api.request({
    method: add ? "PUT" : "DELETE", url: `/user/wishlist/${encodeURIComponent(productId)}`,
  }),
  createOrder: (order) => api.post("/user/orders", order),
  trackOrder: (orderId) => api.get(`/user/orders/${encodeURIComponent(orderId)}/track`),
  resumePayment: (orderId) => api.post(`/user/orders/${encodeURIComponent(orderId)}/payment`),
  cancelOrder: (orderId) => api.patch(`/user/orders/${encodeURIComponent(orderId)}/cancel`),
  addSavedCard: (card) => api.post("/user/saved-cards", card),
  removeSavedCard: (cardId) => api.delete(`/user/saved-cards/${encodeURIComponent(cardId)}`),
  updateNotification: (id, action) =>
    api.patch(`/user/notifications/${encodeURIComponent(id)}`, { action }),
  markAllNotificationsRead: () => api.patch("/user/notifications/read-all"),
  changePassword: (currentPassword, newPassword) =>
    api.put("/user/password", { currentPassword, newPassword }),
}

export const getApiErrorMessage = (error, fallback) => {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message ||
      error.response?.data?.massage ||
      (error.code === "ECONNABORTED"
        ? "The server took too long to respond. Please try again."
        : fallback)
    )
  }

  return fallback
}

export default api

export const getProductImageUrl = (image) =>
  /^\/store\/products\/[^/]+\/(?:image(?:\?|$)|images\/)/.test(image)
    ? `${api.defaults.baseURL.replace(/\/+$/, "")}${image}`
    : image

export const storeApi = {
  products: (config) => api.get("/store/products", config),
  quote: (order, config) => api.post("/store/quote", order, config),
  reviews: (productId, config) => api.get(`/store/products/${encodeURIComponent(productId)}/reviews`, config),
  saveReview: (productId, review) => api.put(`/store/products/${encodeURIComponent(productId)}/reviews`, review),
  subscribe: (email) => api.post("/store/newsletter", { email }),
  adminProducts: () => api.get("/store/admin/products"),
  createProduct: (product) => api.post("/store/admin/products", product),
  updateProduct: (product) => api.put(`/store/admin/products/${encodeURIComponent(product.id)}`, product),
  updateProductInventory: (id, change) => api.patch(`/store/admin/products/${encodeURIComponent(id)}`, change),
  adminCoupons: () => api.get("/store/admin/coupons"),
  createCoupon: (coupon) => api.post("/store/admin/coupons", coupon),
  updateCoupon: (coupon) => api.put(`/store/admin/coupons/${encodeURIComponent(coupon.code)}`, coupon),
  adminOrders: (page) => api.get("/store/admin/orders", { params: { page } }),
  updateOrderStatus: (id, status) => api.patch(`/store/admin/orders/${encodeURIComponent(id)}`, { status }),
}
