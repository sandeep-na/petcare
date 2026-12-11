import { useEffect, useMemo, useState } from "react"
import {
  FiArchive,
  FiHeart,
  FiMapPin,
  FiPackage,
  FiPlus,
  FiTrash2,
  FiUser,
  FiX,
} from "react-icons/fi"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { getProductImageUrl, accountApi, getApiErrorMessage, userApi } from "../../api"
import useAuth from "../common/useAuth"
import Newsletter from "../common/Newsletter"
import ServiceBenefits from "../common/ServiceBenefits"
import ProductCard from "../common/ProductCard"
import { useCatalog } from "../common/catalogContext"
import { useWishlist } from "../common/useWishlist"
import { EMPTY_ADDRESS } from "../common/addressStorage"
const ACCOUNT_TABS = [
  "Account Details",
  "Orders",
  "Wishlist",
  "Addresses",
  "Saved Cards",
  "Notifications",
  "Setting",
  "Log out",
]

const EMPTY_PROFILE = {
  firstName: "",
  lastName: "",
  phone: "",
  email: "",
  address: "",
}

const ORDER_STATUSES = ["All", "Awaiting Payment", "In Progress", "Shipped", "Delivered", "Cancelled"]
const canCancel = (order) => order.status === "Awaiting Payment" ||
  (order.status === "In Progress" && (order.legacy || order.paymentMethod === "cash-on-delivery"))
const formatPrice = (price) => `$${Number(price).toFixed(2)}`
const EMPTY_CARD = { brand: "Visa", lastFour: "" }
const formatOrderDate = (date) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date))

const formatNotificationTime = (date) => {
  const timestamp = new Date(date)
  const now = new Date()
  const elapsed = now.getTime() - timestamp.getTime()
  if (elapsed < 60 * 1000) return "Just Now"
  if (now.toDateString() === timestamp.toDateString()) {
    return new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(timestamp)
  }
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (yesterday.toDateString() === timestamp.toDateString()) return "Yesterday"
  return formatOrderDate(date)
}

const Myaccount = () => {
  const navigate = useNavigate()
  const { products: productCatalog, refresh: refreshCatalog } = useCatalog()
  const { user, isLoading: isAuthLoading, setUser } = useAuth()
  const [searchParams] = useSearchParams()
  const { wishlistIds, wishlistError } = useWishlist()
  const requestedTab = searchParams.get("tab")
  const [activeTab, setActiveTab] = useState(
    ACCOUNT_TABS.includes(requestedTab) ? requestedTab : "Account Details",
  )
  const [profile, setProfile] = useState(EMPTY_PROFILE)
  const [addresses, setAddresses] = useState({ billing: null, shipping: null })
  const [addressError, setAddressError] = useState("")
  const [addressFormType, setAddressFormType] = useState(null)
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS)
  const [savedCards, setSavedCards] = useState([])
  const [savedCardsError, setSavedCardsError] = useState("")
  const [isAddingCard, setIsAddingCard] = useState(false)
  const [newCard, setNewCard] = useState(EMPTY_CARD)
  const [cardFormError, setCardFormError] = useState("")
  const [orders, setOrders] = useState([])
  const [ordersError, setOrdersError] = useState("")
  const [orderAction, setOrderAction] = useState(false)
  const [orderStatusFilter, setOrderStatusFilter] = useState("All")
  const [orderDateRange, setOrderDateRange] = useState("all")
  const [orderDateCutoff, setOrderDateCutoff] = useState(null)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [passwords, setPasswords] = useState({
    current: "",
    next: "",
    confirm: "",
  })
  const [notice, setNotice] = useState("")
  const [noticeIsError, setNoticeIsError] = useState(false)
  const [notificationItems, setNotificationItems] = useState([])
  const [notificationsError, setNotificationsError] = useState("")
  const [accountLoading, setAccountLoading] = useState(true)
  const [accountLoadError, setAccountLoadError] = useState("")
  const [accountOwnerId, setAccountOwnerId] = useState(null)
  const [accountLoadAttempt, setAccountLoadAttempt] = useState(0)
  const [showLogoutConfirmation, setShowLogoutConfirmation] = useState(false)
  const [logoutError, setLogoutError] = useState("")
  const [logoutLoading, setLogoutLoading] = useState(false)
  const accountUserId = user?.id

  useEffect(() => {
    if (!isAuthLoading && !user) navigate("/login", { replace: true })
  }, [isAuthLoading, navigate, user])

  useEffect(() => {
    let active = true
    if (isAuthLoading || !accountUserId) return () => { active = false }

    accountApi.get()
      .then(({ data }) => {
        if (!active) return
        const [firstName = "", ...lastNameParts] = data.profile.fullName.trim().split(/\s+/)
        setProfile({
          firstName,
          lastName: lastNameParts.join(" "),
          phone: data.profile.phone ?? "",
          email: data.profile.email,
          address: data.profile.address ?? "",
        })
        setAddresses(data.addresses ?? { billing: null, shipping: null })
        setOrders(data.orders ?? [])
        setSavedCards(data.savedCards ?? [])
        setNotificationItems(data.notifications ?? [])
        setAccountLoadError("")
        setAccountOwnerId(accountUserId)
      })
      .catch((error) => {
        if (!active) return
        setAccountLoadError(getApiErrorMessage(error, "Account data could not be loaded."))
        setAccountOwnerId(accountUserId)
      })
      .finally(() => {
        if (active) setAccountLoading(false)
      })
    return () => { active = false }
  }, [accountLoadAttempt, isAuthLoading, accountUserId])

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesStatus =
        orderStatusFilter === "All" || order.status === orderStatusFilter
      const orderTime = Date.parse(order.createdAt)
      const matchesDate = !orderDateCutoff || orderTime >= orderDateCutoff
      return matchesStatus && matchesDate
    })
  }, [orders, orderDateCutoff, orderStatusFilter])

  const handleDateRangeChange = (event) => {
    const range = event.target.value
    const rangeDays = {
      "30-days": 30,
      "90-days": 90,
      "365-days": 365,
    }[range]
    setOrderDateRange(range)
    setOrderDateCutoff(
      rangeDays
        ? Date.now() - rangeDays * 24 * 60 * 60 * 1000
        : null,
    )
  }

  const cancelOrder = async (orderId) => {
    setOrderAction(true)
    try {
      const { data } = await accountApi.cancelOrder(orderId)
      setOrders(data.orders)
      refreshCatalog()
      setSelectedOrder((current) =>
        current?.id === orderId
          ? data.orders.find((order) => order.id === orderId) ?? current
          : current,
      )
      setNotificationItems(data.notifications ?? notificationItems)
      setOrdersError("")
    } catch (error) {
      setOrdersError(getApiErrorMessage(error, "The order could not be cancelled."))
    } finally {
      setOrderAction(false)
    }
  }

  const resumePayment = async (orderId) => {
    setOrderAction(true)
    setOrdersError("")
    try {
      const { data } = await accountApi.resumePayment(orderId)
      if (data.checkoutUrl) window.location.assign(data.checkoutUrl)
      else {
        setSelectedOrder(null)
        setAccountLoadAttempt((attempt) => attempt + 1)
      }
    } catch (error) {
      setOrdersError(getApiErrorMessage(error, "Payment could not be opened."))
    } finally {
      setOrderAction(false)
    }
  }

  const updateProfileField = (event) => {
    const { name, value } = event.target
    setProfile((current) => ({ ...current, [name]: value }))
  }

  const saveProfile = async (event) => {
    event.preventDefault()
    setNotice("")
    setNoticeIsError(false)
    try {
      if (passwords.current || passwords.next || passwords.confirm) {
        if (!passwords.current || !passwords.next || !passwords.confirm) {
          throw new Error("Fill all three password fields to request a password change.")
        }
        if (passwords.next.length < 8) {
          throw new Error("Your new password must be at least 8 characters.")
        }
        if (passwords.next !== passwords.confirm) {
          throw new Error("The new password and confirmation do not match.")
        }
      }

      const { data } = await accountApi.updateProfile(profile)
      setProfile((current) => ({ ...current, ...data.profile }))
      setUser(data.profile)
      setNotificationItems(data.notifications ?? notificationItems)
      if (passwords.current) {
        try {
          await accountApi.changePassword(passwords.current, passwords.next)
          setPasswords({ current: "", next: "", confirm: "" })
          setNotice("Your account details and password were updated.")
        } catch (error) {
          setNotice(
            `Your account details were saved, but the password was not changed: ${getApiErrorMessage(error, "Please try again.")}`,
          )
          setNoticeIsError(true)
        }
      } else {
        setNotice("Your account details were saved to your account.")
      }
    } catch (error) {
      setNotice(getApiErrorMessage(error, "Your account changes could not be saved."))
      setNoticeIsError(true)
    }
  }

  const handleTabClick = (tab) => {
    setNotice("")
    if (tab === "Log out") {
      setLogoutError("")
      setShowLogoutConfirmation(true)
      return
    }
    setActiveTab(tab)
  }

  const confirmLogout = async () => {
    setLogoutError("")
    try {
      setLogoutLoading(true)
      const response = await userApi.logout()
      if (response.data?.message !== "logout success") {
        throw new Error("The server did not confirm sign out.")
      }
      setUser(null)
      window.localStorage.removeItem("token")
      setShowLogoutConfirmation(false)
      navigate("/login")
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "We couldn't log you out. Please try again.",
      )
    } finally {
      setLogoutLoading(false)
    }
  }

  const updateNotifications = async (request) => {
    try {
      const { data } = await request()
      setNotificationItems(data.notifications)
      setNotificationsError("")
    } catch (error) {
      setNotificationsError(getApiErrorMessage(error, "Notifications could not be updated."))
    }
  }

  const markNotificationRead = (notificationId) => {
    void updateNotifications(() => accountApi.updateNotification(notificationId, "read"))
  }

  const dismissNotification = (notificationId) => {
    void updateNotifications(() => accountApi.updateNotification(notificationId, "dismiss"))
  }

  const markAllNotificationsRead = () => {
    void updateNotifications(() => accountApi.markAllNotificationsRead())
  }

  const openAddressForm = (type) => {
    setAddressError("")
    setNotice("")
    setAddressFormType(type)
    setAddressForm(addresses[type] ?? EMPTY_ADDRESS)
  }

  const saveAddress = async (event) => {
    event.preventDefault()
    try {
      const { data } = await accountApi.updateAddress(addressFormType, addressForm)
      setAddresses(data.addresses)
      setNotificationItems(data.notifications ?? notificationItems)
      setAddressFormType(null)
      setNotice(
        `${addressFormType === "billing" ? "Billing" : "Shipping"} address saved to your account.`,
      )
      setNoticeIsError(false)
      setAddressError("")
    } catch (error) {
      setAddressError(getApiErrorMessage(error, "The address could not be saved."))
    }
  }

  const updateAddressField = (event) => {
    const { name, value } = event.target
    setAddressForm((current) => ({ ...current, [name]: value }))
  }

  const addSavedCard = async (event) => {
    event.preventDefault()
    if (!/^\d{4}$/.test(newCard.lastFour)) {
      setCardFormError("Enter the last four digits of your card.")
      return
    }
    const card = { id: crypto.randomUUID(), ...newCard }
    try {
      const { data } = await accountApi.addSavedCard(card)
      setSavedCards(data.savedCards)
      setNotificationItems(data.notifications ?? notificationItems)
      setNewCard(EMPTY_CARD)
      setIsAddingCard(false)
      setSavedCardsError("")
      setCardFormError("")
      setNotice("Card label saved.")
      setNoticeIsError(false)
    } catch (error) {
      setNewCard(EMPTY_CARD)
      setSavedCardsError(getApiErrorMessage(error, "Card display details could not be saved."))
    }
  }

  const closeCardForm = () => {
    setIsAddingCard(false)
    setNewCard(EMPTY_CARD)
    setCardFormError("")
  }

  const updateCardField = (event) => {
    const { name, value } = event.target
    setCardFormError("")
    setNewCard((current) => ({ ...current, [name]: value }))
  }

  const removeSavedCard = async (cardId) => {
    try {
      const { data } = await accountApi.removeSavedCard(cardId)
      setSavedCards(data.savedCards)
      setSavedCardsError("")
      setNotice("Saved card removed.")
      setNoticeIsError(false)
    } catch (error) {
      setSavedCardsError(getApiErrorMessage(error, "The saved card could not be removed."))
    }
  }

  const accountInputClass =
    "mt-1.5 w-full rounded-md border border-[#dedede] px-3 py-2.5 text-sm text-[#555] outline-none transition focus:border-[#0866c2]"

  const renderProfileFields = (includeNames = false) => (
    <>
      {includeNames && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-xs font-medium text-[#555]">
            First Name
            <input
              name="firstName"
              autoComplete="given-name"
              value={profile.firstName}
              onChange={updateProfileField}
              placeholder="First name"
              className={accountInputClass}
            />
          </label>
          <label className="block text-xs font-medium text-[#555]">
            Last Name
            <input
              name="lastName"
              autoComplete="family-name"
              value={profile.lastName}
              onChange={updateProfileField}
              placeholder="Last name"
              className={accountInputClass}
            />
          </label>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-xs font-medium text-[#555]">
          Phone Number
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            value={profile.phone}
            onChange={updateProfileField}
            placeholder="Phone number"
            className={accountInputClass}
          />
        </label>
        <label className="block text-xs font-medium text-[#555]">
          Email Address
          <input
            name="email"
            type="email"
            autoComplete="email"
            value={profile.email}
            onChange={updateProfileField}
            placeholder="Email address"
            className={accountInputClass}
          />
        </label>
      </div>
      <label className="block text-xs font-medium text-[#555]">
        Address
        <input
          name="address"
          autoComplete="street-address"
          value={profile.address}
          onChange={updateProfileField}
          placeholder="Street address"
          className={accountInputClass}
        />
      </label>
    </>
  )

  const wishlistProducts = wishlistIds
    .map((productId) =>
      productCatalog.find((product) => String(product.id) === productId),
    )
    .filter(Boolean)

  if (isAuthLoading || !user) {
    return (
      <main className="flex min-h-[50vh] items-center justify-center px-4 text-sm text-[#666]">
        {isAuthLoading ? "Loading your account..." : "Redirecting to sign in..."}
      </main>
    )
  }

  if (accountLoading || accountOwnerId !== user.id) {
    return (
      <main className="flex min-h-[50vh] items-center justify-center px-4 text-sm text-[#666]">
        Loading your account details...
      </main>
    )
  }

  if (accountLoadError) {
    return (
      <main className="mx-auto flex min-h-[50vh] max-w-[1256px] flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-sm text-rose-700" role="alert">{accountLoadError}</p>
        <button
          type="button"
          onClick={() => {
            setAccountLoading(true)
            setAccountLoadError("")
            setAccountOwnerId(null)
            setAccountLoadAttempt((attempt) => attempt + 1)
          }}
          className="rounded-md bg-[#ffac00] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ec9d00]"
        >
          Try again
        </button>
      </main>
    )
  }

  return (
    <>
      <main className="mx-auto w-full max-w-[1256px] px-4 pb-10">
        <nav aria-label="Breadcrumb" className="border-b border-[#e5e5e5] py-4 text-xs text-[#777]">
          <Link to="/" className="hover:text-[#0866c2]">Homepage</Link>
          <span className="mx-2" aria-hidden="true">&gt;</span>
          <Link to="/shop" className="hover:text-[#0866c2]">Shop</Link>
          <span className="mx-2" aria-hidden="true">&gt;</span>
          <span className="text-[#0866c2]" aria-current="page">
            {activeTab === "Wishlist"
              ? "Wishlist"
              : activeTab === "Orders"
                ? "Order"
                : "My Account"}
          </span>
        </nav>

        {user.role === "admin" && <Link to="/admin" className="mt-4 inline-block text-sm font-semibold text-[#0866c2] underline">Store Admin</Link>}
        <nav
          aria-label="Account sections"
          className="mt-5 overflow-x-auto border-b border-[#dedede]"
        >
          <ul className="flex min-w-max gap-6 sm:gap-8">
            {ACCOUNT_TABS.map((tab) => (
              <li key={tab}>
                <button
                  type="button"
                  onClick={() => handleTabClick(tab)}
                  aria-current={activeTab === tab ? "page" : undefined}
                  className={`border-b-2 px-0.5 pb-3 text-sm transition-colors ${
                    activeTab === tab
                      ? "border-[#ffac00] font-semibold text-[#333]"
                      : "border-transparent text-[#666] hover:text-[#0866c2]"
                  }`}
                >
                  {tab}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <section className="min-h-[420px] py-6 sm:py-7">
          {activeTab === "Account Details" && (
            <form onSubmit={saveProfile} className="max-w-[920px] space-y-7">
              <div>
                <h1 className="mb-4 text-base font-semibold">Basis Information:</h1>
                <div className="space-y-3.5">{renderProfileFields(true)}</div>
                <p className="mt-3 text-xs text-[#888]">
                  Profile information is saved to your account.
                </p>
              </div>

              <div>
                <h2 className="mb-4 text-base font-semibold">Change Password:</h2>
                <div className="max-w-[520px] space-y-3.5">
                  <label className="block text-xs font-medium text-[#555]">
                    Current password (leave blank to leave unchanged)
                    <input
                      type="password"
                      autoComplete="current-password"
                      value={passwords.current}
                      onChange={(event) =>
                        setPasswords((current) => ({
                          ...current,
                          current: event.target.value,
                        }))
                      }
                      className={accountInputClass}
                    />
                  </label>
                  <label className="block text-xs font-medium text-[#555]">
                    New password
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={passwords.next}
                      onChange={(event) =>
                        setPasswords((current) => ({
                          ...current,
                          next: event.target.value,
                        }))
                      }
                      className={accountInputClass}
                    />
                  </label>
                  <label className="block text-xs font-medium text-[#555]">
                    Confirm new password
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={passwords.confirm}
                      onChange={(event) =>
                        setPasswords((current) => ({
                          ...current,
                          confirm: event.target.value,
                        }))
                      }
                      className={accountInputClass}
                    />
                  </label>
                </div>
              </div>

              <button
                type="submit"
                className="rounded-md bg-[#ffac00] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#ec9d00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffac00]"
              >
                Save Changes
              </button>
            </form>
          )}

          {activeTab === "Orders" && (
            <div>
              <h1 className="mb-5 text-2xl font-semibold text-[#323232]">Order</h1>
              {orders.length > 0 && (
                <>
                  <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter orders by status">
                      {ORDER_STATUSES.map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setOrderStatusFilter(status)}
                          aria-pressed={orderStatusFilter === status}
                          className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
                            orderStatusFilter === status
                              ? "border-[#0866c2] bg-white font-medium text-[#0866c2]"
                              : "border-[#dedede] text-[#666] hover:border-[#0866c2]"
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                    <label className="sr-only" htmlFor="orders-date-range">
                      Select date range
                    </label>
                    <select
                      id="orders-date-range"
                      value={orderDateRange}
                      onChange={handleDateRangeChange}
                      className="w-full rounded-md border border-[#dedede] bg-white px-3 py-2 text-xs text-[#555] outline-none focus:border-[#0866c2] sm:w-auto"
                    >
                      <option value="all">Select Date Range</option>
                      <option value="30-days">Last 30 days</option>
                      <option value="90-days">Last 90 days</option>
                      <option value="365-days">Last year</option>
                    </select>
                  </div>

                  <p className="mb-4 text-xs leading-5 text-[#888]">
                    Demo orders are saved to your account. No payment or shipment
                    is processed.
                  </p>
                </>
              )}
              {ordersError && (
                <p className="mb-4 rounded bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">
                  {ordersError}
                </p>
              )}

              {filteredOrders.length ? (
                <ul className="divide-y divide-[#e5e5e5]">
                  {filteredOrders.map((order) => {
                    const firstItem = order.items[0]
                    const itemCount = order.items.reduce(
                      (count, item) => count + item.quantity,
                      0,
                    )
                    const statusStyle = {
                      "Awaiting Payment": "bg-yellow-50 text-yellow-800 before:bg-yellow-500",
                      "In Progress": "bg-orange-50 text-orange-700 before:bg-orange-500",
                      Shipped: "bg-blue-50 text-blue-700 before:bg-blue-500",
                      Delivered: "bg-lime-50 text-lime-700 before:bg-lime-500",
                      Cancelled: "bg-rose-50 text-rose-700 before:bg-rose-500",
                    }[order.status]

                    return (
                      <li key={order.id} className="py-4 sm:py-5">
                        <div className="mb-3 flex flex-wrap items-center gap-2.5 text-[11px] text-[#777]">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 before:size-1.5 before:rounded-full ${statusStyle}`}>
                            {order.status}
                          </span>
                          <span className="hidden h-4 border-l border-[#ddd] sm:block" aria-hidden="true" />
                          <time dateTime={order.createdAt}>
                            {formatOrderDate(order.createdAt)}
                          </time>
                        </div>

                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <Link
                              to={`/detail/${encodeURIComponent(firstItem.product.id)}`}
                              className="flex size-14 shrink-0 items-center justify-center rounded border border-[#e5e5e5] bg-white p-1.5 sm:size-16"
                              aria-label={`View ${firstItem.product.name}`}
                            >
                              {firstItem.product.image ? (
                                <img src={getProductImageUrl(firstItem.product.image)} alt="" className="h-full w-full object-contain" />
                              ) : (
                                <span className="text-2xl" aria-hidden="true">
                                  {firstItem.product.visual} {firstItem.product.package}
                                </span>
                              )}
                            </Link>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#444]">
                                Order ID: {order.id}
                              </p>
                              <p className="mt-1 line-clamp-2 text-xs text-[#777]">
                                {firstItem.product.name}
                                {order.items.length > 1
                                  ? ` and ${order.items.length - 1} other product${order.items.length > 2 ? "s" : ""}`
                                  : ""}{" "}
                                × {itemCount}
                              </p>
                              <p className="mt-1 text-sm font-semibold text-[#444]">
                                {formatPrice(order.total)}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 gap-2 sm:w-[118px] sm:flex-col">
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(order)}
                              className="flex-1 rounded bg-[#f7f7f7] px-3 py-2 text-xs text-[#555] transition-colors hover:bg-[#eee] sm:w-full"
                            >
                              View Order
                            </button>
                            {order.status === "Awaiting Payment" && (
                              <button type="button" disabled={orderAction} onClick={() => resumePayment(order.id)} className="rounded bg-[#0866c2] px-3 py-2 text-xs text-white disabled:opacity-50">Continue Payment</button>
                            )}
                            {canCancel(order) && (
                              <button
                                type="button"
                                disabled={orderAction}
                                onClick={() => cancelOrder(order.id)}
                                className="flex-1 rounded bg-[#ef584c] px-3 py-2 text-xs text-white transition-colors hover:bg-[#d9473c] sm:w-full"
                              >
                                Cancel Order
                              </button>
                            )}
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                orders.length ? (
                  <div className="rounded-md border border-dashed border-[#ddd] px-4 py-10 text-center">
                    <p className="text-sm text-[#777]">
                      No orders match the selected filters.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setOrderStatusFilter("All")
                        setOrderDateRange("all")
                        setOrderDateCutoff(null)
                      }}
                      className="mt-3 text-sm font-medium text-[#0866c2] hover:underline"
                    >
                      Clear filters
                    </button>
                  </div>
                ) : (
                  <div className="flex min-h-[370px] flex-col items-center justify-center px-4 pb-8 text-center">
                    <FiPackage
                      className="mb-3 size-[150px] text-[#075bd3]"
                      strokeWidth={1.15}
                      aria-hidden="true"
                    />
                    <p className="text-lg font-medium text-[#383838]">
                      No Order Has Been Made Yet
                    </p>
                    <Link
                      to="/shop"
                      className="mt-7 flex min-h-11 w-full max-w-[326px] items-center justify-center rounded bg-[#ffac00] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#ec9d00]"
                    >
                      Browse Products
                    </Link>
                  </div>
                )
              )}

              {selectedOrder && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
                  role="presentation"
                  onMouseDown={(event) => {
                    if (event.target === event.currentTarget) setSelectedOrder(null)
                  }}
                >
                  <section
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="order-dialog-title"
                    className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white p-5 shadow-xl sm:p-6"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h2 id="order-dialog-title" className="text-lg font-semibold">
                          Order Details
                        </h2>
                        <p className="mt-1 text-xs text-[#777]">{selectedOrder.id}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(null)}
                        aria-label="Close order details"
                        className="rounded p-1 text-[#777] hover:bg-[#f3f3f3]"
                      >
                        <FiX aria-hidden="true" />
                      </button>
                    </div>
                    <p className="mt-4 text-sm">
                      Status: <span className="font-medium">{selectedOrder.status}</span>
                    </p>
                    <p className="mt-1 text-sm text-[#666]">
                      Placed {formatOrderDate(selectedOrder.createdAt)}
                    </p>
                    <ul className="mt-4 divide-y divide-[#e5e5e5] border-y border-[#e5e5e5]">
                      {selectedOrder.items.map(({ product, quantity }) => (
                        <li key={product.id} className="flex justify-between gap-4 py-3 text-sm">
                          <span>{product.name} × {quantity}</span>
                          <span className="shrink-0">
                            {formatPrice(Number(product.price) * quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 flex justify-between font-semibold">
                      <span>Total</span>
                      <span>{formatPrice(selectedOrder.total)}</span>
                    </div>
                    {selectedOrder.legacy ? (
                      <p className="mt-4 text-xs text-[#555]">This order was saved before the current checkout was added.</p>
                    ) : (
                      <>
                        <p className="mt-4 text-sm">Payment: {selectedOrder.paymentStatus}</p>
                        {selectedOrder.shippingAddress && (
                          <p className="mt-1 text-sm text-[#555]">
                            Ship to {selectedOrder.shippingAddress.name || [selectedOrder.shippingAddress.firstName, selectedOrder.shippingAddress.lastName].join(" ")} · {selectedOrder.shippingAddress.address1}, {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.postalCode}
                          </p>
                        )}
                        {selectedOrder.notes && <p className="mt-1 text-sm text-[#555]">Order notes: {selectedOrder.notes}</p>}
                        <Link className="mt-3 block text-sm text-[#0866c2] underline" to={`/track-order?order=${encodeURIComponent(selectedOrder.id)}`}>Track this order</Link>
                      </>
                    )}
                    {ordersError && <p role="alert" className="mt-3 text-sm text-rose-700">{ordersError}</p>}
                    {canCancel(selectedOrder) && (
                      <button
                        type="button"
                        disabled={orderAction}
                        onClick={() => cancelOrder(selectedOrder.id)}
                        className="mt-4 rounded bg-[#ef584c] px-4 py-2 text-sm font-medium text-white hover:bg-[#d9473c]"
                      >
                        Cancel Order
                      </button>
                    )}
                  </section>
                </div>
              )}
            </div>
          )}

          {activeTab === "Wishlist" && (
            <div>
              <div className="mb-4 flex items-center justify-between gap-3">
                <h1 className="text-base font-semibold">Wishlist</h1>
                {wishlistProducts.length > 0 && (
                  <p className="text-xs text-[#888]">
                    {wishlistProducts.length} {wishlistProducts.length === 1 ? "item" : "items"}
                  </p>
                )}
              </div>
              {wishlistError && (
                <p className="mb-4 text-sm text-rose-700" role="alert">{wishlistError}</p>
              )}
              {wishlistProducts.length ? (
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                  {wishlistProducts.map((product) => (
                    <li key={product.id} className="min-w-0">
                      <ProductCard product={product} />
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex min-h-[330px] flex-col items-center justify-center px-4 py-10 text-center">
                  <FiHeart
                    className="mb-5 size-[104px] text-[#075bd3] sm:size-[116px]"
                    strokeWidth={1.35}
                    aria-hidden="true"
                  />
                  <p className="text-base font-medium text-[#383838]">
                    No Items Added Yet.
                  </p>
                  <Link
                    to="/shop"
                    className="mt-6 flex min-h-11 w-full max-w-[288px] items-center justify-center rounded bg-[#ffac00] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#ec9d00]"
                  >
                    Browse Products
                  </Link>
                </div>
              )}
            </div>
          )}

          {activeTab === "Addresses" && (
            <div>
              {notice && !noticeIsError && (
                <p className="mb-6 bg-[#25a84a] px-4 py-4 text-sm text-white" role="status">
                  {notice}
                </p>
              )}
              {addressError && (
                <p className="mb-4 rounded bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
                  {addressError}
                </p>
              )}
              <p className="mb-6 text-sm text-[#555]">
                The following addresses will be used on the checkout page by default.
              </p>
              <div className="grid gap-5 lg:grid-cols-2">
                {[
                  ["billing", "Billing Address"],
                  ["shipping", "Shipping Address"],
                ].map(([type, title]) => {
                  const address = addresses[type]
                  return (
                    <section key={type} className="rounded-lg bg-[#f7f7f7] p-5 sm:p-6">
                      <h1 className="text-xl font-semibold text-[#333] sm:text-2xl">
                        {title}
                      </h1>
                      <div className="mt-4 flex justify-end">
                        <button
                          type="button"
                          onClick={() => openAddressForm(type)}
                          className="text-sm font-medium text-[#0866c2] hover:underline"
                        >
                          {address ? `Edit ${type} address` : `Add ${type} address`}
                        </button>
                      </div>
                      <div className="min-h-12 rounded-lg bg-white px-3.5 py-3 text-sm leading-6 text-[#555]">
                        {address ? (
                          <>
                            <p>{address.firstName} {address.lastName}</p>
                            <p>{address.address1}</p>
                            {address.address2 && <p>{address.address2}</p>}
                            <p>{address.city}</p>
                            <p>{address.postalCode}</p>
                            <p>{address.state}</p>
                            <p>{address.country}</p>
                            {address.phone && <p>{address.phone}</p>}
                            {address.email && <p className="break-all">{address.email}</p>}
                          </>
                        ) : (
                          <p>You have not set up this type of address yet.</p>
                        )}
                      </div>
                    </section>
                  )
                })}
              </div>

              {addressFormType && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
                  role="presentation"
                  onMouseDown={(event) => {
                    if (event.target === event.currentTarget) setAddressFormType(null)
                  }}
                >
                  <section
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="address-form-title"
                    className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-5 shadow-xl sm:p-6"
                  >
                    <h2 id="address-form-title" className="mb-5 text-lg font-semibold">
                      {addressFormType === "billing" ? "Billing Address" : "Shipping Address"}
                    </h2>
                    <form onSubmit={saveAddress} className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        {[
                          ["firstName", "First name"],
                          ["lastName", "Last name"],
                        ].map(([name, label]) => (
                          <label key={name} className="block text-xs font-medium text-[#555]">
                            {label} *
                            <input
                              name={name}
                              required
                              value={addressForm[name]}
                              onChange={updateAddressField}
                              className={accountInputClass}
                            />
                          </label>
                        ))}
                      </div>
                      <label className="block text-xs font-medium text-[#555]">
                        Country / Region *
                        <select
                          name="country"
                          required
                          value={addressForm.country}
                          onChange={updateAddressField}
                          className={`${accountInputClass} bg-white`}
                        >
                          <option value="">Select a country</option>
                          <option>India</option>
                          <option>United States</option>
                          <option>United Kingdom</option>
                          <option>Canada</option>
                        </select>
                      </label>
                      <label className="block text-xs font-medium text-[#555]">
                        Street address *
                        <input
                          name="address1"
                          required
                          value={addressForm.address1}
                          onChange={updateAddressField}
                          placeholder="House number and street"
                          className={accountInputClass}
                        />
                      </label>
                      <label className="block text-xs font-medium text-[#555]">
                        Apartment, suite, unit (optional)
                        <input
                          name="address2"
                          value={addressForm.address2}
                          onChange={updateAddressField}
                          className={accountInputClass}
                        />
                      </label>
                      <div className="grid gap-4 sm:grid-cols-2">
                        {[
                          ["city", "Town / City"],
                          ["state", "State"],
                          ["postalCode", "ZIP / PIN Code"],
                          ["phone", "Phone"],
                        ].map(([name, label]) => (
                          <label key={name} className="block text-xs font-medium text-[#555]">
                            {label} *
                            <input
                              name={name}
                              required
                              type={name === "phone" ? "tel" : "text"}
                              value={addressForm[name]}
                              onChange={updateAddressField}
                              className={accountInputClass}
                            />
                          </label>
                        ))}
                      </div>
                      <label className="block text-xs font-medium text-[#555]">
                        Email address
                        <input
                          name="email"
                          type="email"
                          value={addressForm.email}
                          onChange={updateAddressField}
                          className={accountInputClass}
                        />
                      </label>
                      {addressError && (
                        <p className="text-sm text-rose-700" role="alert">{addressError}</p>
                      )}
                      <div className="flex flex-wrap justify-end gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setAddressFormType(null)}
                          className="rounded-md border border-[#ddd] px-4 py-2.5 text-sm text-[#555] hover:bg-[#f7f7f7]"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="rounded-md bg-[#ffac00] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ec9d00]"
                        >
                          Save Address
                        </button>
                      </div>
                    </form>
                  </section>
                </div>
              )}
            </div>
          )}

          {activeTab === "Saved Cards" && (
            <div>
              <div className="space-y-5">
                <button
                  type="button"
                  onClick={() => {
                    setNotice("")
                    setCardFormError("")
                    setNewCard(EMPTY_CARD)
                    setIsAddingCard(true)
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#ffac00] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#ec9d00]"
                >
                  <FiPlus aria-hidden="true" />
                  Add New Card
                </button>

                {savedCardsError && (
                  <p className="rounded bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
                    {savedCardsError}
                  </p>
                )}
                {notice && !noticeIsError && (
                  <p className="text-sm text-green-700" role="status">{notice}</p>
                )}

                {savedCards.length ? (
                  <ul className="divide-y divide-[#dedede]">
                    {savedCards.map((card) => (
                      <li key={card.id} className="flex items-center gap-4 py-4 sm:gap-6">
                        <button
                          type="button"
                          onClick={() => removeSavedCard(card.id)}
                          aria-label={`Remove ${card.brand} ending in ${card.lastFour}`}
                          className="shrink-0 p-1 text-[#ff625b] transition-colors hover:text-red-700 focus-visible:outline-2 focus-visible:outline-[#ff625b]"
                        >
                          <FiTrash2 aria-hidden="true" className="size-4" />
                        </button>
                        <div className="flex size-[74px] shrink-0 items-center justify-center rounded-md border border-[#dedede] bg-white">
                          {card.brand === "Mastercard" ? (
                            <span className="flex items-center" aria-label="Mastercard">
                              <span className="-mr-2.5 size-7 rounded-full bg-[#eb001b]" />
                              <span className="size-7 rounded-full bg-[#f79e1b]/95" />
                            </span>
                          ) : (
                            <span
                              className="text-xl font-extrabold italic tracking-tight text-[#1a1f71]"
                              aria-label="Visa"
                            >
                              VISA
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <h2 className="text-sm font-semibold text-[#383838]">
                            {card.brand}
                          </h2>
                          <p className="mt-2 text-sm text-[#555]">
                            XXXX XXXX XXXX {card.lastFour}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-[#777]">
                    No saved card display details yet.
                  </p>
                )}

                <p className="text-xs leading-5 text-[#888]">
                  Card labels show the card network and last four digits for reference.
                </p>
              </div>

              {isAddingCard && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
                  role="presentation"
                  onMouseDown={(event) => {
                    if (event.target === event.currentTarget) closeCardForm()
                  }}
                >
                  <section
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="add-card-title"
                    className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl sm:p-6"
                  >
                    <div className="mb-5 flex items-center justify-between gap-4">
                      <h2 id="add-card-title" className="text-lg font-semibold">
                        Add New Card
                      </h2>
                      <button
                        type="button"
                        onClick={closeCardForm}
                        aria-label="Close add card form"
                        className="rounded p-1 text-[#777] hover:bg-[#f3f3f3]"
                      >
                        <FiX aria-hidden="true" />
                      </button>
                    </div>
                    <form onSubmit={addSavedCard} className="space-y-4">
                      <label className="block text-sm">
                        Card network
                        <select name="brand" value={newCard.brand} onChange={updateCardField} className="mt-1 w-full rounded border border-[#ccc] px-3 py-2">
                          <option>Visa</option>
                          <option>Mastercard</option>
                        </select>
                      </label>
                      <label className="block text-sm">
                        Last four digits
                        <input name="lastFour" inputMode="numeric" autoComplete="off" required maxLength={4} pattern="[0-9]{4}" value={newCard.lastFour} onChange={updateCardField} className="mt-1 w-full rounded border border-[#ccc] px-3 py-2" />
                      </label>
                      {cardFormError && (
                        <p className="text-sm text-rose-700" role="alert">
                          {cardFormError}
                        </p>
                      )}
                      {savedCardsError && (
                        <p className="text-sm text-rose-700" role="alert">
                          {savedCardsError}
                        </p>
                      )}
                      <div className="flex justify-end gap-3 pt-1">
                        <button
                          type="button"
                          onClick={closeCardForm}
                          className="rounded-md border border-[#ddd] px-4 py-2.5 text-sm text-[#555] hover:bg-[#f7f7f7]"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="rounded-md bg-[#ffac00] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ec9d00]"
                        >
                          Save Card
                        </button>
                      </div>
                    </form>
                  </section>
                </div>
              )}
            </div>
          )}

          {activeTab === "Notifications" && (
            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-base font-semibold">Notifications</h1>
                {notificationItems.some((item) => !item.read) && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-xs font-medium text-[#0866c2] hover:underline"
                  >
                    Mark all as read
                  </button>
                )}
              </div>
              {notificationsError && (
                <p className="mb-3 rounded bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">
                  {notificationsError}
                </p>
              )}
              {notificationItems.length ? (
                <ul className="divide-y divide-[#dedede]">
                  {notificationItems.map((item) => {
                    const NotificationIcon = {
                      profile: FiUser,
                      order: FiArchive,
                      delivery: FiPackage,
                      address: FiMapPin,
                      card: FiArchive,
                    }[item.type] ?? FiUser

                    return (
                      <li
                        key={item.id}
                        className={`flex items-center gap-3 py-4 sm:gap-4 sm:py-[18px] ${
                          item.read ? "opacity-70" : ""
                        }`}
                      >
                        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#f7f7f7] text-[#777] sm:size-14">
                          <NotificationIcon className="size-5 stroke-[1.4]" aria-hidden="true" />
                        </span>
                        <button
                          type="button"
                          onClick={() => markNotificationRead(item.id)}
                          className="min-w-0 flex-1 text-left"
                          aria-label={`${item.read ? "Read" : "Mark as read"}: ${item.title}`}
                        >
                          <span className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-[#383838]">
                              {item.title}
                            </span>
                            {!item.read && (
                              <span className="size-1.5 shrink-0 rounded-full bg-[#0866c2]" aria-label="Unread" />
                            )}
                          </span>
                          <span className="mt-1 block text-sm leading-5 text-[#555]">
                            {item.description}
                          </span>
                        </button>
                        <time
                          dateTime={item.createdAt}
                          className="hidden shrink-0 text-right text-xs text-[#555] sm:block sm:min-w-[88px] sm:text-sm"
                        >
                          {formatNotificationTime(item.createdAt)}
                        </time>
                        <button
                          type="button"
                          onClick={() => dismissNotification(item.id)}
                          aria-label={`Dismiss notification: ${item.title}`}
                          className="shrink-0 rounded p-1 text-[#999] hover:bg-[#f3f3f3] hover:text-[#555]"
                        >
                          <FiX aria-hidden="true" className="size-4" />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className="border-t border-[#dedede] py-8 text-center text-sm text-[#777]">
                  No notifications yet. Your account activity will appear here.
                </p>
              )}
            </div>
          )}

          {activeTab === "Setting" && (
            <div className="max-w-[600px]">
              <h1 className="text-base font-semibold">Account Settings</h1>
              <p className="mt-3 text-sm leading-6 text-[#777]">
                Your profile and wishlist are saved to your account. Password changes are handled securely by the account service.
              </p>
            </div>
          )}

          {notice && (
            <p
              className={`mt-4 text-sm ${noticeIsError ? "text-rose-700" : "text-green-700"}`}
              role="status"
            >
              {notice}
            </p>
          )}
        </section>
      </main>
      {showLogoutConfirmation && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setShowLogoutConfirmation(false)
                setLogoutError("")
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="logout-dialog-title"
              className="relative w-full max-w-[390px] rounded-lg bg-white px-6 pb-6 pt-10 text-center shadow-2xl sm:px-7"
            >
              <button
                type="button"
                onClick={() => {
                  setShowLogoutConfirmation(false)
                  setLogoutError("")
                }}
                aria-label="Close logout confirmation"
                className="absolute right-4 top-4 text-2xl leading-none text-[#777] hover:text-[#333]"
              >
                ×
              </button>
              <div
                className="relative mx-auto mb-4 h-[125px] w-[145px]"
                aria-hidden="true"
              >
                <div className="absolute right-7 top-4 h-[94px] w-[60px] rounded-r border-[7px] border-l-0 border-[#82aeea]" />
                <div className="absolute left-3 top-2 h-[112px] w-[64px] -skew-y-[8deg] rounded-md bg-[#0758c9] shadow-sm">
                  <span className="absolute right-2 top-1/2 size-2 -translate-y-1/2 rounded-full bg-white" />
                </div>
                <div
                  className="absolute right-0 top-[39px] h-[62px] w-[76px] bg-[#ffac00]"
                  style={{
                    clipPath:
                      "polygon(0 25%, 48% 25%, 48% 0, 100% 50%, 48% 100%, 48% 75%, 0 75%)",
                  }}
                />
              </div>
              <h2
                id="logout-dialog-title"
                className="mb-6 text-lg font-semibold text-[#333] sm:text-xl"
              >
                Are You Sure You Want To Logout?
              </h2>
              {logoutError && (
                <p className="mb-4 text-sm text-rose-700" role="alert">
                  {logoutError}
                </p>
              )}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={confirmLogout}
                  disabled={logoutLoading}
                  className="w-full rounded-md bg-[#ffac00] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#ec9d00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffac00] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {logoutLoading ? "Logging out..." : "Logout"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowLogoutConfirmation(false)
                    setLogoutError("")
                  }}
                  className="w-full rounded-md border border-[#dedede] bg-white px-4 py-2.5 text-sm font-medium text-[#0866c2] transition-colors hover:bg-[#f7f7f7]"
                >
                  Cancel
                </button>
              </div>
            </section>
          </div>
      )}
      <ServiceBenefits />
      <Newsletter />
    </>
  )
}

export default Myaccount
