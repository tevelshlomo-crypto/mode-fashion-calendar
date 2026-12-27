import { env } from "cloudflare:workers"
import { SiteHeader } from "../site-header"
import ImageSearch from "./image-search"

export const dynamic = "force-dynamic"
export const metadata = {
  title: "שופינג — MODE",
  description: "חיפוש בגדים ואביזרים לפי תמונה והשוואת מחירים ודירוגים בחנויות.",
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
            <p>חפשו פריט לפי תמונה והשוו חנויות, מחירים וביקורות.</p>
          </div>
          <ImageSearch connected={Boolean(env.SERPAPI_KEY?.trim())} />
        </div>
      </main>
    </>
  )
}
