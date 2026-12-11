import { useEffect, useState } from "react"
import { getApiErrorMessage, storeApi } from "../../api"
import { CatalogContext } from "./catalogContext"

const EMPTY_CATALOG = { products: [], shipping: null, onlinePayment: false }

export default function CatalogProvider({ children }) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    storeApi.products({ signal: controller.signal })
      .then(({ data }) => setResult({ data, revision, error: "" }))
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({ revision, error: getApiErrorMessage(error, "Products could not be loaded.") })
        }
      })
    return () => controller.abort()
  }, [revision])

  return (
    <CatalogContext.Provider value={{
      ...(result?.data ?? EMPTY_CATALOG),
      loading: result?.revision !== revision,
      error: result?.revision === revision ? result.error : "",
      refresh: () => setRevision((current) => current + 1),
    }}>
      {children}
    </CatalogContext.Provider>
  )
}
