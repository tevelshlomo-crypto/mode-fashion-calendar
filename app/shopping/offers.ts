export const markets = {
  il: "ישראל",
  us: "ארה״ב",
  gb: "בריטניה",
  fr: "צרפת",
  it: "איטליה",
  es: "ספרד",
  de: "גרמניה",
}
export type Market = keyof typeof markets
export type Offer = {
  title: string
  link: string
  store: string
  thumbnail?: string
  price: string
  amount: number
  currency: string
  rating?: number
  reviews?: number
  inStock?: boolean
}
export const maxUpload = 490000
