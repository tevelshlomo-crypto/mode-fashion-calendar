export const categories = {
  week: "שבועות אופנה",
  show: "תצוגות",
  magazine: "מגזינים",
  exhibition: "תערוכות",
  special: "אירועים מיוחדים",
}
export const categoryName = {
  week: "שבוע אופנה",
  show: "תצוגת אופנה",
  magazine: "מגזין",
  exhibition: "תערוכה",
  special: "אירוע מיוחד",
}
export type Category = keyof typeof categories
export const photoTypes = ["cover", "photo", "exhibit", "art", "collection"] as const
export type Photo = {
  type: (typeof photoTypes)[number]
  file?: string
  page: string
  url: string
  credit: string
}
export type EventItem = {
  id: string
  kind: Category
  title: string
  place: string
  start: string
  end?: string
  ongoing?: boolean
  time?: string
  until?: string
  zone?: string
  venue?: string
  description: string
  photo?: Photo
  language?: "en" | "es"
  source: string
  official: string
  vogue?: string
  archive?: string
  tentative?: boolean
  issue?: string
  tag?: string
}
export const months = "ינואר פברואר מרץ אפריל מאי יוני יולי אוגוסט ספטמבר אוקטובר נובמבר דצמבר".split(" ")
export const days = "ראשון שני שלישי רביעי חמישי שישי שבת".split(" ")
export const pad = (n: number) => String(n).padStart(2, "0")
export const toDate = (s: string) => new Date(s + "T12:00:00Z")
export const iso = (d: Date) => d.toISOString().slice(0, 10)
export const nowInIsrael = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jerusalem" }).format(new Date())
export function addDays(s: string, n: number) {
  const d = toDate(s)
  d.setUTCDate(d.getUTCDate() + n)
  return iso(d)
}
export function moveMonth(s: string, n: number) {
  const d = toDate(s.slice(0, 7) + "-01")
  d.setUTCMonth(d.getUTCMonth() + n)
  return iso(d)
}
export const monthLabel = (s: string) => months[+s.slice(5, 7) - 1] + " " + s.slice(0, 4)
export const dateLabel = (s: string, year = true) =>
  +s.slice(8) + " ב" + months[+s.slice(5, 7) - 1] + (year ? " " + s.slice(0, 4) : "")
export const intersects = (e: EventItem, a: string, b = a) =>
  e.start <= b && (e.ongoing || (e.end ?? e.start) >= a)
export const marked = (e: EventItem, d: string) =>
  e.start === d ||
  e.end === d ||
  ((e.kind === "week" || (e.kind === "special" && !!e.end)) && intersects(e, d))
export function timeUTC(e: EventItem, t: string) {
  const stamp = Date.parse(e.start + "T" + t + ":00Z")
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: e.zone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(stamp))
  return new Date(2 * stamp - Date.parse(parts.replace(" ", "T") + ":00Z"))
}
export const byTime = (a: EventItem, b: EventItem) =>
  (a.start + (a.time ?? "99")).localeCompare(b.start + (b.time ?? "99"))

// Apply this to every source, including pre-policy edits stored in D1.
export function eligible(e: EventItem) {
  return e.kind !== "magazine" || e.language === "en" || e.language === "es"
}

export const inWeek = (e: EventItem, week: EventItem) =>
  e.kind === "show" && e.place === week.place && intersects(week, e.start)
