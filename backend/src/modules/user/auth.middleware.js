import jwt from "jsonwebtoken"
import User from "./user.model.js"

const authenticateUser = async (req, res, next) => {
    const cookieValue = (req.headers.cookie ?? "")
        .split(";")
        .map((cookie) => cookie.trim())
        .find((cookie) => cookie.startsWith("sandeep="))
        ?.slice("sandeep=".length)

    if (!cookieValue) {
        return res.status(401).json({ message: "Please sign in to continue." })
    }

    try {
        const payload = jwt.verify(decodeURIComponent(cookieValue), process.env.JWT_SECRET)
        if (typeof payload !== "object" || typeof payload.id !== "string") {
            return res.status(401).json({ message: "Your session is invalid. Please sign in again." })
        }

        const user = await User.findById(payload.id)
        if (!user || (payload.version ?? 0) !== user.sessionVersion) {
            return res.status(401).json({ message: "Your session is no longer valid. Please sign in again." })
        }

        req.user = user
        return next()
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError || error instanceof URIError) {
            return res.status(401).json({ message: "Your session is invalid. Please sign in again." })
        }
        console.error("Could not authenticate account request.", error)
        return res.status(500).json({ message: "Internal server error." })
    }
}

export default authenticateUser
