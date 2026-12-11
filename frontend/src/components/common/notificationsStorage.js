const NOTIFICATIONS_STORAGE_KEY = "petcare-account-notifications"

export const readNotifications = () => {
  const savedNotifications = window.localStorage.getItem(NOTIFICATIONS_STORAGE_KEY)
  if (!savedNotifications) return []

  const notifications = JSON.parse(savedNotifications)
  if (
    !Array.isArray(notifications) ||
    notifications.some(
      (notification) =>
        !notification ||
        typeof notification.id !== "string" ||
        typeof notification.title !== "string" ||
        typeof notification.description !== "string" ||
        typeof notification.type !== "string" ||
        typeof notification.read !== "boolean" ||
        !Number.isFinite(Date.parse(notification.createdAt)),
    )
  ) {
    throw new Error("Saved notification data is invalid.")
  }

  return notifications
}

export const writeNotifications = (notifications) => {
  window.localStorage.setItem(
    NOTIFICATIONS_STORAGE_KEY,
    JSON.stringify(notifications),
  )
}

export const addNotification = ({ type, title, description }) => {
  const notifications = readNotifications()
  const notification = {
    id: `notification-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    title,
    description,
    createdAt: new Date().toISOString(),
    read: false,
  }
  writeNotifications([notification, ...notifications])
  return notification
}
