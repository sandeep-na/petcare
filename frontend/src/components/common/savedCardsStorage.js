const SAVED_CARDS_KEY = "petcare-saved-card-display"

export const readSavedCards = () => {
  const savedCards = window.localStorage.getItem(SAVED_CARDS_KEY)
  if (!savedCards) return []

  const cards = JSON.parse(savedCards)
  if (
    !Array.isArray(cards) ||
    cards.some(
      (card) =>
        !card ||
        typeof card.id !== "string" ||
        !["Visa", "Mastercard"].includes(card.brand) ||
        typeof card.lastFour !== "string" ||
        !/^\d{4}$/.test(card.lastFour),
    )
  ) {
    throw new Error("Saved card display data is invalid.")
  }

  return cards
}

export const writeSavedCards = (cards) => {
  window.localStorage.setItem(SAVED_CARDS_KEY, JSON.stringify(cards))
}
