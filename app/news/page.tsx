import { SiteHeader } from "../site-header"
import Directory from "./directory"

export const metadata = {
  title: "חדשות אופנה — MODE",
  description: "מדריך למקורות מקצועיים לחדשות התעשייה, לסקירות מסלול ולתערוכות אופנה.",
}
export default function NewsPage() {
  return (
    <>
      <SiteHeader page="/news" />
      <main className="hub">
        <div className="wrap">
          <div className="intro">
            <div className="kicker" dir="ltr">
              THE READING LIST
            </div>
            <h1>חדשות אופנה</h1>
            <p>מקורות מקצועיים לחדשות הענף, לביקורות מסלול ולתערוכות אופנה.</p>
          </div>
          <Directory />
        </div>
      </main>
    </>
  )
}
