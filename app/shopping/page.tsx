import { SiteHeader } from "../site-header"
import ImageSearch from "./image-search"

export const metadata = {
  title: "שופינג — MODE",
  description: "חיפוש בגדים ואביזרים לפי תמונה בעזרת Google Lens.",
}
export default function ShoppingPage() {
  return (
    <>
      <SiteHeader page="/shopping" />
      <main className="hub">
        <div className="wrap">
          <div className="intro">
            <div className="kicker" dir="ltr">
              VISUAL SHOPPING
            </div>
            <h1>שופינג</h1>
            <p>ראיתם פריט שאהבתם? חפשו אותו בחנויות לפי תמונה.</p>
          </div>
          <ImageSearch />
        </div>
      </main>
    </>
  )
}
