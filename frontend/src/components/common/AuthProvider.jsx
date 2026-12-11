import { useEffect, useState } from "react"
import { userApi } from "../../api"
import AuthContext from "./authContext"

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true

    userApi
      .currentUser()
      .then((response) => {
        if (active) setUser(response.data?.user ?? null)
      })
      .catch((error) => {
        if (error.response?.status !== 401) {
          console.error("Could not restore the signed-in user.", error)
        }
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <AuthContext.Provider value={{ user, isLoading, setUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export default AuthProvider
