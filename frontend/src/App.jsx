import { Route, Routes } from "react-router-dom"
import Login from "./components/login/Login"
import Register from "./components/register/Register"
import Home from "./components/home/Home"
import Header from "./components/common/Header"
import Footer from "./components/common/Footer"
import Detaill from "./components/Detail/Detaill"
import Shop from "./components/shop/Shop"
import Cart from "./components/Cart/Cart"
import { CartProvider } from "./components/common/CartContext"
import Checkout from "./components/checkout/Checkout"
import Myaccount from "./components/myaccount/Myaccount"
import { WishlistProvider } from "./components/common/WishlistContext"
import Faq from "./components/faq/Faq"
import About from "./components/about/About"
import Policy from "./components/policy/Policy"
import Terms from "./components/terms/Terms"
import TrcakOrder from "./components/Track/TrcakOrder"
import ForgotPassword from "./components/forgot-password/ForgotPassword"
import SetNewPassword from "./components/forgot-password/SetNewPassword"
import AuthProvider from "./components/common/AuthProvider"
import CatalogProvider from "./components/common/CatalogProvider"
import Admin from "./components/admin/Admin"


const App = () => {
  return (
    <CatalogProvider>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <div className="min-h-screen bg-white font-[Montserrat,sans-serif] text-[#323232]">
              <Header />
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/set-new-password" element={<SetNewPassword />} />
                <Route path="/register" element={<Register />} />
                <Route path="/detail/:productId" element={<Detaill />} />
                <Route path="/detail" element={<Detaill />} />
                <Route path="/shop" element={<Shop />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/myaccount" element={<Myaccount />} />
                <Route path="/faq" element={<Faq />} />
                <Route path="/about" element={<About />} />
                <Route path="/policy" element={<Policy />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/track-order" element={<TrcakOrder />} />
                <Route path="*" element={<main className="mx-auto max-w-5xl p-8">Page not found</main>} />
              </Routes>
              <Footer />
            </div>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </CatalogProvider>
  )
}

export default App
