"use client"
import { useState } from "react"
import { ArrowUpLeft, Star, ShoppingBag } from "lucide-react"
import { markets, type Offer, type Market } from "./offers"

export type ResultSet = { offers: Offer[]; market?: Market; size?: number; date?: string }
function Photo({ item }: { item: Offer }) {
  const [error, setError] = useState(false)
  if (error || !item.thumbnail)
    return (
      <span className="missingProduct">
        <ShoppingBag size={28} />
      </span>
    )
  // Use the merchant or Lens thumbnail directly, without sharing the uploaded image.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={item.thumbnail}
      loading="lazy"
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setError(true)}
    />
  )
}
function Reviews({ item }: { item: Offer }) {
  const count = item.reviews
  const stars = item.rating
  if (count === 0) return <span>לא פורסמו ביקורות</span>
  if (!stars && !count) return <span>אין נתוני ביקורות</span>
  return (
    <span className="reviewInfo">
      {stars && (
        <>
          <Star size={15} fill="currentColor" aria-hidden />
          <bdi dir="ltr">{stars.toFixed(1)} / 5</bdi>
        </>
      )}
      {stars && count ? " · " : null}
      {count ? (count === 1 ? "ביקורת אחת" : count.toLocaleString("he-IL") + " ביקורות") : "דירוג המוצר"}
    </span>
  )
}

export default function Results({ results }: { results: ResultSet }) {
  const [order, setOrder] = useState("match")
  const [store, setStore] = useState("")
  const { offers, market, date, size } = results
  const stores = [...new Set(offers.map((o) => o.store))]
  const filtered = offers.filter((o) => !store || o.store === store)
  const sameCurrency = new Set(offers.map((o) => o.currency)).size === 1
  if (order === "cost" && sameCurrency) filtered.sort((a, b) => a.amount - b.amount)
  if (order === "stars")
    filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.reviews || 0) - (a.reviews || 0))
  return (
    <>
      <div className="kicker" dir="ltr">
        {market ? "GOOGLE LENS" : "MODE CATALOG"}
      </div>
      <h2>{offers.length ? "פריטים דומים בחנויות" : "לא נמצאו התאמות עם מחיר"}</h2>
      <p className="matchNote">
        {market
          ? "חיפוש ב־Google Lens לפי אזור " + markets[market] + "."
          : "השוואה במכשיר מול " +
            size +
            " פריטים בקטלוג האמריקאי של Nike, Gymshark ו־Zappos. המחירים והביקורות נבדקו ב־" +
            date?.split("-").reverse().join(".") +
            "."}{" "}
        {offers.length
          ? "ההתאמה היא לפי מראה. יש לוודא את הדגם, המידה והמחיר העדכני בחנות. המחיר אינו כולל בהכרח משלוח ומסים."
          : "נסו תמונה ברורה יותר של פריט בודד, על רקע אחיד."}
      </p>
      {offers.length > 0 && (
        <>
          <div className="matchTools">
            <strong aria-live="polite">
              {filtered.length === 1 ? "הצעה אחת" : filtered.length + " הצעות"}
            </strong>
            {stores.length > 1 && (
              <select aria-label="סינון לפי חנות" value={store} onChange={(e) => setStore(e.target.value)}>
                <option value="">כל החנויות ({stores.length})</option>
                {stores.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            )}
            <select aria-label="מיון הצעות" value={order} onChange={(e) => setOrder(e.target.value)}>
              <option value="match">לפי התאמה</option>
              {sameCurrency && <option value="cost">מחיר מהנמוך לגבוה</option>}
              <option value="stars">דירוג גבוה תחילה</option>
            </select>
          </div>
          <div className="matchGrid">
            {filtered.map((item) => (
              <a key={item.link} href={item.link} className="offer" target="_blank" rel="noopener noreferrer">
                <div className="offerImage">
                  <Photo item={item} />
                </div>
                <div className="offerBody">
                  <div className="offerHead">
                    <bdi>{item.store}</bdi>
                    <strong dir="ltr">{item.price}</strong>
                  </div>
                  <h3 dir="auto">{item.title}</h3>
                  <div className="offerRating">
                    <Reviews item={item} />
                  </div>
                  <div className="shopGo">
                    <span>{item.reviews || item.rating ? "למוצר ולביקורות בחנות" : "למוצר בחנות"}</span>
                    <ArrowUpLeft size={19} />
                  </div>
                </div>
              </a>
            ))}
          </div>
        </>
      )}
    </>
  )
}
