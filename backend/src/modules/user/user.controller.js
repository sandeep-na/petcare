import createmodel from "./user.model.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt"
import { accountOrders, cancelOrder, createOrder, StoreError } from "../store/order.service.js"
import { cancelPendingPayment, onlineAvailable, paymentLink } from "../store/payment.js"
import { Order, Product } from "../store/store.model.js"

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
const getAuthCookieOptions = () => ({
    httpOnly: true,
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    secure: process.env.NODE_ENV === "production",
})
const publicUser = (user) => ({
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone ?? "",
    address: user.address ?? "",
    role: user.role,
})
const addAccountNotification = (user, { type, title, description }) => {
    user.notifications.unshift({
        id: `notification-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        type,
        title,
        description,
        createdAt: new Date(),
        read: false,
    })
    user.notifications = user.notifications.slice(0, 100)
}
const isValidAddress = (address) =>
    address &&
    ["firstName", "lastName", "country", "address1", "city", "state", "postalCode", "phone"]
        .every((field) => typeof address[field] === "string" && address[field].trim())

const createuser = {
    loginUser: async (req,res)=> {
        try{
            const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
            const password = typeof req.body.password === "string" ? req.body.password : "";

            if(!email || !password){
                return res.status(400).json({message:"Email and password are required."})
            }
            if(!isValidEmail(email)){
                return res.status(400).json({message:"Enter a valid email address."})
            }
            const userRecord = await createmodel.findOne({email});
            if(!userRecord){
                return res.status(401).json({message:"Invalid email or password."})
            }
             const matchPassword = await bcrypt.compare(password, userRecord.password );
            if(!matchPassword){
                return res.status(401).json({message:"Invalid email or password."})
            }
            const accessToken = jwt.sign({ id: userRecord._id, version: userRecord.sessionVersion }, process.env.JWT_SECRET, {expiresIn:"10days"})
             return res
                .status(200)
                .cookie("sandeep", accessToken, {
                    ...getAuthCookieOptions(),
                    maxAge: 10 * 24 * 60 * 60 * 1000,
                })
                .json({
                    message: "login success",
                    user: publicUser(userRecord),
                })
        }
        catch(error){
            console.error("User login error.", error);
            return res.status(500).json({message:"Internal server error."})        
        }
    },

    currentUser: (req, res) => res.json({ user: publicUser(req.user) }),

    accountData: async (req, res) => {
        return res.status(200).json({
            profile: publicUser(req.user),
            addresses: req.user.addresses,
            wishlist: req.user.wishlist,
            orders: await accountOrders(req.user),
            savedCards: req.user.savedCards,
            notifications: req.user.notifications,
        })
    },

    updateProfile: async (req, res) => {
        try {
            const firstName = typeof req.body.firstName === "string" ? req.body.firstName.trim() : ""
            const lastName = typeof req.body.lastName === "string" ? req.body.lastName.trim() : ""
            const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : ""
            const phone = typeof req.body.phone === "string" ? req.body.phone.trim() : ""
            const address = typeof req.body.address === "string" ? req.body.address.trim() : ""
            if (!firstName || !email || !isValidEmail(email)) {
                return res.status(400).json({ message: "A first name and valid email are required." })
            }
            if (email !== req.user.email && await createmodel.exists({ email, _id: { $ne: req.user._id } })) {
                return res.status(409).json({ message: "This email is already in use." })
            }
            const fullName = [firstName, lastName].filter(Boolean).join(" ")
            const changed = fullName !== req.user.fullName || email !== req.user.email ||
                phone !== req.user.phone || address !== req.user.address
            req.user.fullName = fullName
            if (email !== req.user.email) req.user.emailVerifiedAt = undefined
            req.user.email = email
            req.user.phone = phone
            req.user.address = address
            if (changed) {
                addAccountNotification(req.user, {
                    type: "profile",
                    title: "Profile updated successfully.",
                    description: "Your account details were updated.",
                })
            }
            await req.user.save()
            return res.status(200).json({ profile: publicUser(req.user), notifications: req.user.notifications })
        } catch (error) {
            console.error("Could not update account profile.", error)
            return res.status(500).json({ message: "Your profile could not be updated." })
        }
    },

    updateAddress: async (req, res) => {
        try {
            const { type, address } = req.body
            if (!["billing", "shipping"].includes(type) || !isValidAddress(address)) {
                return res.status(400).json({ message: "Provide a complete valid billing or shipping address." })
            }
            req.user.addresses[type] = address
            addAccountNotification(req.user, {
                type: "address",
                title: "Address updated successfully.",
                description: `${type === "billing" ? "Billing" : "Shipping"} address was saved.`,
            })
            await req.user.save()
            return res.status(200).json({ addresses: req.user.addresses, notifications: req.user.notifications })
        } catch (error) {
            console.error("Could not save account address.", error)
            return res.status(500).json({ message: "The address could not be saved." })
        }
    },

    updateWishlist: async (req, res) => {
        const productIds = req.body.productIds
        if (!Array.isArray(productIds) || productIds.length > 100 ||
            productIds.some((id) => typeof id !== "string" || !id.trim() || id.length > 100)) {
            return res.status(400).json({ message: "Wishlist data is invalid." })
        }
        try {
            req.user.wishlist = [...new Set(productIds)]
            await req.user.save()
            return res.status(200).json({ wishlist: req.user.wishlist })
        } catch (error) {
            console.error("Could not save account wishlist.", error)
            return res.status(500).json({ message: "The wishlist could not be saved." })
        }
    },

    setWishlistItem: async (req, res) => {
        const productId = req.params.productId
        if (!productId || productId.length > 80) throw new StoreError(400, "Invalid product.")
        const userFilter = { _id: req.user._id }
        if (req.method === "DELETE") {
            await createmodel.updateOne(userFilter, { $pull: { wishlist: productId } })
            return res.sendStatus(204)
        }
        if (!await Product.exists({ id: productId, active: true })) throw new StoreError(404, "Product not found.")
        const result = await createmodel.updateOne({
            ...userFilter,
            $or: [{ wishlist: productId }, { "wishlist.99": { $exists: false } }],
        }, { $addToSet: { wishlist: productId } })
        if (!result.matchedCount) throw new StoreError(409, "Your wishlist can contain up to 100 products.")
        return res.sendStatus(204)
    },

    createOrder: async (req, res) => {
        const { order, created } = await createOrder(req.user, req.body, onlineAvailable())
        let checkoutUrl
        try {
            checkoutUrl = await paymentLink(order)
        } catch (error) {
            if (order.paymentMethod !== "stripe") throw error
            console.error("Could not open the payment link for a saved order.", error.code ?? error.name)
        }
        const saved = order.paymentMethod === "stripe" && !checkoutUrl ? await Order.findById(order._id) : order
        return res.status(created ? 201 : 200).json({
            order: { id: saved.id, status: saved.status, total: saved.total, paymentMethod: saved.paymentMethod },
            checkoutUrl,
        })
    },

    resumePayment: async (req, res) => {
        const order = await Order.findOne({ user: req.user._id, id: req.params.orderId })
        if (!order) throw new StoreError(404, "Order not found.")
        return res.json({ checkoutUrl: await paymentLink(order) })
    },

    trackOrder: async (req, res) => {
        const order = await Order.findOne({ user: req.user._id, id: req.params.orderId.toUpperCase() })
            .select("id status paymentStatus createdAt updatedAt shippedAt deliveredAt -_id").lean()
        if (!order) throw new StoreError(404, "Order not found in your account.")
        return res.json({ order })
    },

    cancelOrder: async (req, res) => {
        const filter = { user: req.user._id, id: req.params.orderId }
        const order = await Order.findOne(filter)
        if (order) {
            if (order.status === "Awaiting Payment") await cancelPendingPayment(order)
            else await cancelOrder(filter, { allowAlreadyCancelled: true })
        } else {
            const legacyOrder = req.user.orders.find((entry) => entry.id === req.params.orderId)
            if (!legacyOrder) throw new StoreError(404, "Order not found.")
            if (legacyOrder.status !== "In Progress") throw new StoreError(409, "Only in-progress orders can be cancelled.")
            legacyOrder.status = "Cancelled"
            addAccountNotification(req.user, {
                type: "order", title: "Order cancelled.", description: `Order ${legacyOrder.id} was cancelled.`,
            })
            await req.user.save()
        }
        const updatedUser = await createmodel.findById(req.user._id)
        return res.json({ orders: await accountOrders(updatedUser), notifications: updatedUser.notifications })
    },

    addSavedCard: async (req, res) => {
        const { id, brand, lastFour } = req.body
        if (typeof id !== "string" || id.length > 80 ||
            !["Visa", "Mastercard"].includes(brand) ||
            typeof lastFour !== "string" || !/^\d{4}$/.test(lastFour)) {
            return res.status(400).json({ message: "Only a supported card brand and last four digits can be saved." })
        }
        try {
            if (req.user.savedCards.some((card) => card.id === id)) {
                return res.status(409).json({ message: "This masked card is already saved." })
            }
            req.user.savedCards.push({ id, brand, lastFour })
            addAccountNotification(req.user, {
                type: "card",
                title: "Card display details saved.",
                description: `A masked ${brand} entry ending in ${lastFour} was added.`,
            })
            await req.user.save()
            return res.status(201).json({ savedCards: req.user.savedCards, notifications: req.user.notifications })
        } catch (error) {
            console.error("Could not save masked card entry.", error)
            return res.status(500).json({ message: "The card display entry could not be saved." })
        }
    },

    removeSavedCard: async (req, res) => {
        const originalLength = req.user.savedCards.length
        req.user.savedCards = req.user.savedCards.filter((card) => card.id !== req.params.cardId)
        if (req.user.savedCards.length === originalLength) {
            return res.status(404).json({ message: "Saved card not found." })
        }
        try {
            await req.user.save()
            return res.status(200).json({ savedCards: req.user.savedCards })
        } catch (error) {
            console.error("Could not remove masked card entry.", error)
            return res.status(500).json({ message: "The saved card could not be removed." })
        }
    },

    updateNotification: async (req, res) => {
        const notification = req.user.notifications.find((item) => item.id === req.params.notificationId)
        if (!notification) return res.status(404).json({ message: "Notification not found." })
        const action = req.body.action
        if (action === "read") notification.read = true
        else if (action === "dismiss") {
            req.user.notifications = req.user.notifications.filter((item) => item.id !== req.params.notificationId)
        } else {
            return res.status(400).json({ message: "Notification action is invalid." })
        }
        try {
            await req.user.save()
            return res.status(200).json({ notifications: req.user.notifications })
        } catch (error) {
            console.error("Could not update account notification.", error)
            return res.status(500).json({ message: "The notification could not be updated." })
        }
    },

    markAllNotificationsRead: async (req, res) => {
        try {
            req.user.notifications.forEach((item) => { item.read = true })
            await req.user.save()
            return res.status(200).json({ notifications: req.user.notifications })
        } catch (error) {
            console.error("Could not mark account notifications read.", error)
            return res.status(500).json({ message: "Notifications could not be updated." })
        }
    },

    changePassword: async (req, res) => {
        const currentPassword = typeof req.body.currentPassword === "string" ? req.body.currentPassword : ""
        const newPassword = typeof req.body.newPassword === "string" ? req.body.newPassword : ""
        if (!currentPassword || newPassword.length < 8 || Buffer.byteLength(newPassword) > 72) {
            return res.status(400).json({ message: "Enter your current password and a new password of at least 8 characters." })
        }
        try {
            if (!await bcrypt.compare(currentPassword, req.user.password)) {
                return res.status(401).json({ message: "Current password is incorrect." })
            }
            const password = await bcrypt.hash(newPassword, 10)
            const update = await createmodel.findOneAndUpdate(
                { _id: req.user._id, password: req.user.password },
                { $set: { password }, $unset: { passwordReset: 1 }, $inc: { sessionVersion: 1 } },
                { new: true },
            )
            if (!update) return res.status(409).json({ message: "Your password changed. Sign in and try again." })
            const token = jwt.sign({ id: update.id, version: update.sessionVersion }, process.env.JWT_SECRET, { expiresIn: "10days" })
            return res.cookie("sandeep", token, { ...getAuthCookieOptions(), maxAge: 10 * 24 * 60 * 60 * 1000 })
                .status(200).json({ message: "Password updated successfully." })
        } catch (error) {
            console.error("Could not change account password.", error)
            return res.status(500).json({ message: "Password could not be updated." })
        }
    },

    logoutUser: (_req, res) => {
        return res
            .clearCookie("sandeep", getAuthCookieOptions())
            .status(200)
            .json({ message: "logout success" })
    },
}

export default createuser;
