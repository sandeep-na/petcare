import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { storeApi, getApiErrorMessage } from "../../api"
import useAuth from "./useAuth"

const ProductReviews = ({ product }) => {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState("description")
  const [reviews, setReviews] = useState([])
  const [storageMessage, setStorageMessage] = useState("")
  const [selectedRating, setSelectedRating] = useState(0)
  const [reviewText, setReviewText] = useState("")
  const [formMessage, setFormMessage] = useState("")
  const [pending, setPending] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    storeApi.reviews(product.id, { signal: controller.signal })
      .then(({ data }) => setReviews(data.reviews))
      .catch((error) => {
        if (!controller.signal.aborted) setStorageMessage(getApiErrorMessage(error, "Could not load reviews."))
      })
    return () => controller.abort()
  }, [product.id])

  const ratingSummary = useMemo(
    () =>
      [5, 4, 3, 2, 1].map((rating) => ({
        rating,
        count: reviews.filter((review) => review.rating === rating).length,
      })),
    [reviews],
  )

  const averageRating = reviews.length
    ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length
    : 0

  const description =
    product.description ||
    `${product.name} is listed in our ${product.category} collection.`

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!selectedRating) {
      setFormMessage("Please select a star rating.")
      return
    }
    setPending(true)
    try {
      const { data } = await storeApi.saveReview(product.id, { rating: selectedRating, text: reviewText })
      setReviews((current) => [data.review, ...current.filter((review) => review.id !== data.review.id)])
      setReviewText("")
      setSelectedRating(0)
      setFormMessage("Your review was saved.")
    } catch (error) {
      setFormMessage(getApiErrorMessage(error, "Your review could not be saved."))
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="border-t border-[#e5e5e5]">
      <div className="flex border-b border-[#dedede]" role="tablist" aria-label="Product information">
        <button
          type="button"
          role="tab"
          id="product-description-tab"
          aria-selected={activeTab === "description"}
          aria-controls="product-description-panel"
          onClick={() => setActiveTab("description")}
          className={`border-b-2 px-4 py-4 text-sm transition-colors sm:px-6 sm:text-base ${
            activeTab === "description"
              ? "border-[#ffac00] font-semibold text-[#323232]"
              : "border-transparent text-[#777] hover:text-[#323232]"
          }`}
        >
          Description
        </button>
        <button
          type="button"
          role="tab"
          id="product-reviews-tab"
          aria-selected={activeTab === "reviews"}
          aria-controls="product-reviews-panel"
          onClick={() => setActiveTab("reviews")}
          className={`border-b-2 px-4 py-4 text-sm transition-colors sm:px-6 sm:text-base ${
            activeTab === "reviews"
              ? "border-[#ffac00] font-semibold text-[#323232]"
              : "border-transparent text-[#777] hover:text-[#323232]"
          }`}
        >
          Reviews ({reviews.length})
        </button>
      </div>

      {activeTab === "description" ? (
        <div
          role="tabpanel"
          id="product-description-panel"
          aria-labelledby="product-description-tab"
          className="space-y-3 py-6 text-sm leading-relaxed text-[#666]"
        >
          <p>{description}</p>
          <p>
            Category: {product.category}. Customer rating:{" "}
            {reviews.length ? `${averageRating.toFixed(1)} out of 5` : "No reviews yet"}.
          </p>
        </div>
      ) : (
        <div
          role="tabpanel"
          id="product-reviews-panel"
          aria-labelledby="product-reviews-tab"
          className="grid gap-8 py-6 lg:grid-cols-[200px_minmax(0,1fr)]"
        >
          <aside>
            <h2 className="text-sm font-semibold text-[#323232]">
              Customer Reviews ({reviews.length})
            </h2>
            {reviews.length > 0 && (
              <p className="mt-2 text-sm text-[#666]">
                Average rating: {averageRating.toFixed(1)} / 5
              </p>
            )}
            <div className="mt-4 space-y-3">
              {ratingSummary.map(({ rating, count }) => (
                <div key={rating} className="flex items-center gap-2 text-xs">
                  <span className="w-8 shrink-0 text-[#666]">{rating}.0 ★</span>
                  <div
                    className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#eee]"
                    aria-label={`${count} ${rating}-star reviews`}
                  >
                    <div
                      className="h-full rounded-full bg-[#ffac00]"
                      style={{
                        width: reviews.length ? `${(count / reviews.length) * 100}%` : "0%",
                      }}
                    />
                  </div>
                  <span className="w-4 text-right text-[#777]">{count}</span>
                </div>
              ))}
            </div>
          </aside>

          <div className="min-w-0">
            {storageMessage && (
              <p className="mb-4 text-sm text-rose-600" role="status">
                {storageMessage}
              </p>
            )}
            {reviews.length ? (
              <div className="space-y-4">
                {reviews.map((review) => (
                  <article
                    key={review.id}
                    className="rounded-md border border-[#e5e5e5] p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <h3 className="text-sm font-semibold text-[#323232]">
                          {review.name}
                        </h3>
                        <time className="text-xs text-[#888]">
                          {new Date(review.date).toLocaleDateString()}
                        </time>
                      </div>
                      <span
                        className="text-sm tracking-wide text-[#ffac00]"
                        aria-label={`${review.rating} out of 5 stars`}
                      >
                        {"★".repeat(review.rating)}
                        <span className="text-[#ddd]">
                          {"★".repeat(5 - review.rating)}
                        </span>
                      </span>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#666]">
                      {review.text}
                    </p>
                  </article>
                ))}
              </div>
            ) : (
              <p className="rounded-md border border-dashed border-[#ddd] p-5 text-sm text-[#777]">
                No customer reviews yet. Be the first to share your experience.
              </p>
            )}

            {user ? (
            <form onSubmit={handleSubmit} className="mt-8 max-w-xl">
              <h2 className="text-base font-semibold text-[#323232]">
                Add your review
              </h2>
              <fieldset className="mt-4">
                <legend className="text-sm text-[#666]">Your rating</legend>
                <div className="mt-2 flex flex-row-reverse justify-end gap-1">
                  {[5, 4, 3, 2, 1].map((rating) => (
                    <label key={rating} className="cursor-pointer">
                      <input
                        type="radio"
                        name={`review-rating-${product.id}`}
                        value={rating}
                        checked={selectedRating === rating}
                        onChange={() => setSelectedRating(rating)}
                        className="peer sr-only"
                      />
                      <span
                        className={`text-xl transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#0866c2] ${
                          rating <= selectedRating
                            ? "text-[#ffac00]"
                            : "text-[#ccc] hover:text-[#ffac00]"
                        }`}
                        aria-hidden="true"
                      >
                        ★
                      </span>
                      <span className="sr-only">{rating} stars</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="mt-4 block text-sm text-[#555]">
                Your review
                <textarea
                  required
                  minLength={5}
                  maxLength={1500}
                  rows={4}
                  value={reviewText}
                  onChange={(event) => setReviewText(event.target.value)}
                  placeholder="Share your experience with this product"
                  className="mt-1.5 w-full resize-y rounded-md border border-[#ddd] px-3 py-2.5 text-sm outline-none focus:border-[#0866c2] focus:ring-2 focus:ring-[#0866c2]/10"
                />
              </label>
              <button
                type="submit"
                disabled={pending}
                className="mt-4 rounded-md bg-[#ffac00] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#ed9e00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffac00]"
              >
                Submit
              </button>
              {formMessage && (
                <p className="mt-3 text-sm text-[#666]" role="status">
                  {formMessage}
                </p>
              )}
            </form>
            ) : <p className="mt-5 text-sm"><Link to="/login" className="text-[#0866c2] underline">Sign in</Link> to write a review.</p>}
          </div>
        </div>
      )}
    </section>
  )
}

export default ProductReviews
