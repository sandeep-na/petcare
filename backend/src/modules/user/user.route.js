import createuser from "./user.controller.js";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { requestReset, resetPassword } from "./password-reset.js";
import { registerUser, requestRegistrationCode, resendRegistrationCode, verifyRegistration } from "./registration.js";
import authenticateUser from "./auth.middleware.js";
import { changeCart, getCart } from "../store/cart.service.js";
const userrouter = express.Router();
const authLimit = (limit) => rateLimit({
    limit, windowMs: 15 * 60 * 1000, standardHeaders: "draft-8", legacyHeaders: false,
    message: { message: "Too many attempts. Please try again later." },
})
const loginLimit = authLimit(30)
const resetLimit = authLimit(10)
const registrationLimit = authLimit(10)
const verificationLimit = authLimit(30)
userrouter.post("/registerUser", registrationLimit, registerUser);
userrouter.post("/registration/request", registrationLimit, requestRegistrationCode);
userrouter.post("/registration/resend", registrationLimit, resendRegistrationCode);
userrouter.post("/registration/verify", verificationLimit, verifyRegistration);
userrouter.post("/password-reset/request", resetLimit, requestReset)
userrouter.post("/password-reset/complete", resetLimit, resetPassword)
userrouter.post("/loginUser", loginLimit, createuser.loginUser)
userrouter.get("/me", authenticateUser, createuser.currentUser)
userrouter.post("/logoutUser", createuser.logoutUser)
userrouter.get("/account", authenticateUser, createuser.accountData)
userrouter.put("/profile", authenticateUser, createuser.updateProfile)
userrouter.put("/addresses", authenticateUser, createuser.updateAddress)
userrouter.put("/wishlist", authenticateUser, createuser.updateWishlist)
userrouter.put("/wishlist/:productId", authenticateUser, createuser.setWishlistItem)
userrouter.delete("/wishlist/:productId", authenticateUser, createuser.setWishlistItem)
userrouter.get("/cart", authenticateUser, async (req, res) => {
    res.set("Cache-Control", "no-store").json({ cart: await getCart(req.user._id) })
})
userrouter.patch("/cart", authenticateUser, async (req, res) => {
    res.json({ cart: await changeCart(req.user._id, req.body) })
})
userrouter.post("/orders", authenticateUser, createuser.createOrder)
userrouter.get("/orders/:orderId/track", authenticateUser, createuser.trackOrder)
userrouter.post("/orders/:orderId/payment", authenticateUser, createuser.resumePayment)
userrouter.patch("/orders/:orderId/cancel", authenticateUser, createuser.cancelOrder)
userrouter.post("/saved-cards", authenticateUser, createuser.addSavedCard)
userrouter.delete("/saved-cards/:cardId", authenticateUser, createuser.removeSavedCard)
userrouter.patch("/notifications/read-all", authenticateUser, createuser.markAllNotificationsRead)
userrouter.patch("/notifications/:notificationId", authenticateUser, createuser.updateNotification)
userrouter.put("/password", authenticateUser, createuser.changePassword)
export default userrouter;
