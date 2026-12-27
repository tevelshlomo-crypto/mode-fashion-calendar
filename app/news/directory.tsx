"use client"
import { useState } from "react"
import { ArrowUpLeft, Search } from "lucide-react"

type Resource = { name: string; url: string; focus: string; about: string; es?: boolean }
const sections: { title: string; items: Resource[] }[] = [
  {
    title: "עסקים ושווקים",
    items: [
      {
        name: "The Business of Fashion",
        url: "https://www.businessoffashion.com/",
        focus: "אסטרטגיה וניהול",
        about:
          "ניתוח של עסקאות, חילופי הנהלה והחלטות של קבוצות יוקרה. כדאי להתחיל כאן כדי להבין מדוע מותג משנה כיוון.",
      },
      {
        name: "Vogue Business",
        url: "https://www.vogue.com/business",
        focus: "יוקרה והתנהגות צרכנים",
        about: "מחקרי צרכנים, טכנולוגיה ושיווק. שימושי לבחינת הקשר בין טרנד ברשת לביקוש למוצר.",
      },
      {
        name: "WWD",
        url: "https://wwd.com/business-news/",
        focus: "קמעונאות ודוחות כספיים",
        about: "מדור העסקים של Women’s Wear Daily עוקב אחרי מכירות, רשתות כלבו, מיזוגים ומינויים בענף.",
      },
      {
        name: "FashionUnited",
        url: "https://fashionunited.com/news/business",
        focus: "ביצועי חברות",
        about: "עדכונים לפי חברה על הכנסות, רווחיות, התרחבות וסגירת חנויות. נקודת מוצא להשוואה בין מתחרים.",
      },
      {
        name: "Glossy",
        url: "https://www.glossy.co/fashion/",
        focus: "שיווק ומסחר מקוון",
        about: "ראיונות עם מנהלי מותגים על מכירה ישירה, שיתופי פעולה עם יוצרים וגיוס לקוחות חדשים.",
      },
      {
        name: "Jing Daily",
        url: "https://jingdaily.com/sectors/fashion",
        focus: "שוק היוקרה בסין",
        about: "מעקב אחרי מותגים מקומיים ובינלאומיים בסין, מסחר ברשתות חברתיות והעדפות של צרכנים צעירים.",
      },
      {
        name: "Modaes",
        url: "https://www.modaes.com/empresas",
        focus: "חברות אופנה בספרד",
        es: true,
        about:
          "מדור החברות של העיתון הספרדי מפרט עסקאות, השקעות, אסטרטגיות הפצה ותוכניות צמיחה של רשתות אופנה.",
      },
      {
        name: "FashionUnited España",
        url: "https://fashionunited.es/noticias/empresas",
        focus: "קמעונאות בספרד ובעולם",
        es: true,
        about: "חדשות חברות בספרדית, עם מעקב אחר תוצאות רבעוניות, שינויים בהנהלה ופעילות מותגים בינלאומיים.",
      },
    ],
  },
  {
    title: "תצוגות וקולקציות",
    items: [
      {
        name: "Vogue Runway",
        url: "https://www.vogue.com/fashion-shows",
        focus: "סקירות מסלול",
        about: "חיפוש לפי מעצב ועונה, ביקורת על הקולקציה וגלריית דגמים לפי סדר העלייה למסלול.",
      },
      {
        name: "The Impression",
        url: "https://theimpression.com/fashion-shows/?srway=Review",
        focus: "ביקורת וכיוון יצירתי",
        about:
          "ביקורות תצוגה לצד תמונות של פרטי לבוש ואביזרים. מועיל להשוואת הפרשנות של מבקרים לאותה קולקציה.",
      },
      {
        name: "Tagwalk",
        url: "https://www.tag-walk.com/en/collection/search",
        focus: "מחקר מגמות וקניינות",
        about: "מנוע חיפוש חזותי לדגמי מסלול. אפשר להשוות צבעים, גזרות וחומרים בין בתי אופנה ועונות.",
      },
      {
        name: "FHCM",
        url: "https://www.fhcm.paris/en/paris-fashion-week",
        focus: "לוח התצוגות הרשמי של פריז",
        about:
          "אתר הפדרציה הצרפתית לאופנה. כאן אפשר לאמת מועדים, להבחין בין תצוגה לפרזנטציה ולמצוא שידורים של בתי האופנה.",
      },
    ],
  },
  {
    title: "תערוכות ומוזיאונים",
    items: [
      {
        name: "Wallpaper*",
        url: "https://www.wallpaper.com/fashion-beauty/best-fashion-exhibitions-2027",
        focus: "מדריך תערוכות 2027",
        about: "בחירת המערכת לתערוכות אופנה ברחבי העולם, עם רקע על המעצבים, האוצרים והפריטים שבלב כל תערוכה.",
      },
      {
        name: "The Fashion Studies Journal",
        url: "https://www.fashionstudiesjournal.org/reviews-2/tag/Exhibitions",
        focus: "ביקורת תערוכות",
        about:
          "ארכיון ביקורות מעמיקות על אוצרות אופנה. מתאים למחקר של בחירת הפריטים, עיצוב החלל והסיפור ההיסטורי שמוצג לקהל.",
      },
      {
        name: "The Costume Institute",
        url: "https://www.metmuseum.org/departments/the-costume-institute",
        focus: "מוזיאון המטרופוליטן · ניו יורק",
        about:
          "המקור הרשמי לתערוכות של מכון התלבושות, כולל התערוכה השנתית שמלווה את המט גאלה ופריטים מהאוסף.",
      },
      {
        name: "The Museum at FIT",
        url: "https://www.fitnyc.edu/museum/exhibitions/index.php",
        focus: "תולדות האופנה · ניו יורק",
        about:
          "תערוכות נוכחיות, עתידיות וקודמות של המוזיאון במכון הטכנולוגי לאופנה. שימושי למחקר של סגנונות ותקופות.",
      },
      {
        name: "Palais Galliera",
        url: "https://www.palaisgalliera.paris.fr/en/exhibitions",
        focus: "מוזיאון האופנה · פריז",
        about: "תערוכות רטרוספקטיביות ותצוגות מהאוסף העירוני של פריז, עם מידע על מועדים, פרסומים וקטלוגים.",
      },
      {
        name: "V&A",
        url: "https://www.vam.ac.uk/collections/fashion",
        focus: "אופנה וטקסטיל · לונדון",
        about: "עמוד האופנה של מוזיאון ויקטוריה ואלברט מרכז מאמרי אוצרים, פריטים מהאוסף ומידע על תערוכות.",
      },
    ],
  },
]

export default function Directory() {
  const [section, setSection] = useState("")
  const [query, setQuery] = useState("")
  const words = query.toLowerCase().trim().split(/\s+/)
  const results = sections
    .filter((s) => !section || section === s.title)
    .map((s) => ({
      ...s,
      items: s.items.filter((r) => {
        const text = [r.name, r.focus, r.about, s.title, r.es ? "ספרדית" : "אנגלית", new URL(r.url).hostname]
          .join(" ")
          .toLowerCase()
        return words.every((w) => text.includes(w))
      }),
    }))
    .filter((s) => s.items.length)
  const total = results.reduce((n, s) => n + s.items.length, 0)
  return (
    <>
      <div className="libraryBar">
        <div className="subjects" role="group" aria-label="סינון לפי תחום">
          {["", ...sections.map((s) => s.title)].map((name) => (
            <button key={name} aria-pressed={section === name} onClick={() => setSection(name)}>
              {name || "הכול"}
            </button>
          ))}
        </div>
        <label className="findSource">
          <Search size={18} />
          <input
            type="search"
            aria-label="חיפוש מקור או נושא"
            placeholder="חיפוש מקור או נושא"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <p className="accessNote">
        <span aria-live="polite">{total === 1 ? "מקור אחד" : total + " מקורות"}</span> · הקישורים נפתחים באתרי
        המקור. חלק מהתכנים דורשים הרשמה או מנוי.
      </p>
      {results.map((s) => (
        <section className="sourceGroup" key={s.title}>
          <h2>{s.title}</h2>
          <div className="sourceGrid">
            {s.items.map((r) => (
              <a className="sourceLink" key={r.url} href={r.url} rel="noopener noreferrer" target="_blank">
                <div className="sourceTop">
                  <h3 dir="ltr">{r.name}</h3>
                  <ArrowUpLeft aria-hidden size={24} />
                </div>
                <div className="sourceMeta">
                  {r.focus} · {r.es ? "ספרדית" : "אנגלית"}
                </div>
                <p>{r.about}</p>
              </a>
            ))}
          </div>
        </section>
      ))}
      {!total && (
        <div className="noSources">
          <p>לא נמצאו מקורות מתאימים.</p>
          <button
            onClick={() => {
              setSection("")
              setQuery("")
            }}
          >
            לכל המקורות
          </button>
        </div>
      )}
    </>
  )
}
