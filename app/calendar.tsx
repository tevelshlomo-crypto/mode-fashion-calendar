"use client"
import { useEffect, useState, useRef, type ReactNode } from "react"
import {
  Bookmark,
  Search,
  Menu,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  MapPin,
  Clock3,
  CalendarDays,
  CalendarPlus,
  Check,
  X,
  SlidersHorizontal,
  List,
  LayoutGrid,
  Link2,
  Globe2,
  ExternalLink,
} from "lucide-react"
import {
  type EventItem as Item,
  type Category,
  categories,
  categoryName,
  months,
  days,
  toDate,
  intersects,
  marked,
  inWeek,
  moveMonth,
  addDays,
  monthLabel,
  dateLabel,
  nowInIsrael,
  timeUTC,
} from "./model"
import { SiteHeader } from "./site-header"
import EventImage from "./event-image"
import { download } from "./invite"

type Entry = { event: Item; date: string; active?: boolean }
type Mode = "upcoming" | "month" | "day" | "saved" | "active"
type Modal = "weeks" | "search" | "filter" | "menu" | "month" | "details" | null
const countLabel = (n: number) => (n === 1 ? "אירוע אחד" : n + " אירועים")
const sections = (Object.keys(categories) as Category[]).filter((k) => k !== "week")
const aliases: Record<string, string> = {
  gucci: "גוצי גוצ׳י",
  chanel: "שאנל",
  dior: "דיור",
  vogue: "ווג ווגו",
  elle: "אל",
  prada: "פראדה",
  hermès: "הרמס",
  louis: "לואי ויטון",
  versace: "ורסאצה",
  armani: "ארמני",
  "met gala": "מט גאלה המט גאלה מטגאלה המטגאלה מט גלא המט גלא",
  coachella: "קואצ׳לה קוצ׳לה קואצ׳ילה קואהצ׳לה",
  amfar: "אמפאר",
  "golden globes": "גלובוס הזהב",
  oscars: "אוסקר האוסקר",
  grammy: "גראמי הגראמי גרמי",
  "vogue world": "ווג וורלד",
  cannes: "קאן",
  venice: "ונציה",
  saint: "סן לורן",
  paris: "פריז פריס",
  milan: "מילנו",
  london: "לונדון",
  york: "ניו יורק",
  rafael: "רפאל פברוטי",
  look: "ארבעים שנות אופנה",
  gq: "ג׳י קיו",
  rolling: "רולינג סטון",
  billboard: "בילבורד",
  bazaar: "הרפרס בזאר",
}
const specialFilters: Record<string, string[]> = {
  גאלות: ["גאלה"],
  "שטיח אדום ופרסים": ["שטיח אדום", "טקס פרסים"],
  פסטיבלים: ["פסטיבל מוזיקה", "פסטיבל קולנוע"],
  "ירידים וכנסים": ["יריד מקצועי", "יריד אמנות", "כנס"],
  "חשיפות קולקציה": ["חשיפת קולקציה"],
}
const related: Record<string, [string, string][]> = {
  "met-gala": [
    ["extraordinary", "לתערוכת extraORDINARY"],
    ["met-gala-2026", "לשטיח האדום של 2026"],
  ],
  extraordinary: [["met-gala", "לערב המט גאלה"]],
  "coachella-2027-w1": [
    ["coachella-2027-w2", "לסוף השבוע השני"],
    ["coachella-2026-w1", "לאופנת הפסטיבל ב־2026"],
  ],
  "coachella-2027-w2": [
    ["coachella-2027-w1", "לסוף השבוע הראשון"],
    ["coachella-2026-w2", "לצילומי הבמה מ־2026"],
  ],
}
const celebrityTags = new Set([
  ...specialFilters["גאלות"],
  ...specialFilters["שטיח אדום ופרסים"],
  ...specialFilters["פסטיבלים"],
])
function match(e: Item, query: string) {
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f׳״'’]/g, "")
      .replace(/[־–-]/g, " ")
  const extras = Object.entries(aliases)
    .filter(([k]) => e.title.toLowerCase().includes(k))
    .map(([, v]) => v)
  const all = normalize(
    [
      e.title,
      categories[e.kind],
      categoryName[e.kind],
      e.description,
      e.place,
      e.venue,
      e.tag,
      e.kind === "special" && celebrityTags.has(e.tag || "") ? "אירועי מפורסמים המפורסמים סלבס" : "",
      e.issue,
      e.language === "en" ? "אנגלית" : e.language === "es" ? "ספרדית" : "",
      e.start,
      monthLabel(e.start),
      ...extras,
    ].join(" "),
  )
  return normalize(query)
    .trim()
    .split(/\s+/)
    .every((k) => all.includes(k))
}
function Dialog({
  close,
  label,
  children,
  wide = false,
}: {
  close: () => void
  label: string
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    document.body.style.overflow = "hidden"
    return () => {
      d.close()
      document.body.style.overflow = ""
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={wide ? "wide" : ""}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="interior">
        <button className="close icon" aria-label="סגירה" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  )
}
function DatePanel({
  today,
  month,
  selected,
  items,
  choose,
  change,
  jump,
  reset,
}: {
  today: string
  month: string
  selected: string
  items: Item[]
  choose: (d: string) => void
  change: (s: string) => void
  jump: () => void
  reset: () => void
}) {
  const first = toDate(month).getUTCDay(),
    next = moveMonth(month, 1)
  const count = Math.ceil((first + toDate(addDays(next, -1)).getUTCDate()) / 7) * 7
  const [yr, m] = month.split("-")
  const last = moveMonth(today, 12),
    earliest = "2026-04-01"
  return (
    <section className="month" aria-label="לוח חודשי">
      <div className="heading">
        <button className="monthname" onClick={jump} aria-label={"בחירת חודש, " + monthLabel(month)}>
          {months[+m - 1]} <span>{yr}</span>
          <ChevronDown size={17} />
        </button>
        <div className="pager">
          <button onClick={reset} className="today">
            היום
          </button>
          <button
            className="icon"
            aria-label="החודש הקודם"
            disabled={month <= earliest}
            onClick={() => change(moveMonth(month, -1))}
          >
            <ChevronRight />
          </button>
          <button
            className="icon"
            aria-label="החודש הבא"
            disabled={month >= last}
            onClick={() => change(next)}
          >
            <ChevronLeft />
          </button>
        </div>
      </div>
      <div className="weekdays">
        {days.map((d, i) => (
          <span key={d} title={d}>
            {"אבגדהוש"[i]}׳
          </span>
        ))}
      </div>
      <div className="dates">
        {Array.from({ length: count }, (_, i) => {
          const d = addDays(month, i - first)
          const dot = items.some((e) => marked(e, d))
          const outside = d < month || d >= next
          return (
            <button
              key={d}
              className={[
                "day",
                outside ? "outside" : "",
                d === today ? "now" : "",
                selected === d ? "chosen" : "",
                dot ? "marked" : "",
              ].join(" ")}
              aria-label={dateLabel(d) + (dot ? ", יש אירועים" : "")}
              aria-pressed={selected === d}
              aria-current={d === today ? "date" : undefined}
              disabled={d < earliest || d >= moveMonth(last, 1)}
              onClick={() => choose(d)}
            >
              <span>{+d.slice(-2)}</span>
            </button>
          )
        })}
      </div>
      <div className="legend">
        <span>
          <i />
          היום
        </span>
        <span>
          <i />
          מועד אירוע
        </span>
      </div>
    </section>
  )
}
function Star({ active, toggle, title }: { active: boolean; toggle: () => void; title: string }) {
  const label = (active ? "הסרה מהשמורים" : "שמירה") + " · " + title
  return (
    <button
      className={"icon star" + (active ? " on" : "")}
      onClick={toggle}
      aria-label={label}
      title={label}
      aria-pressed={active}
    >
      <Bookmark size={21} fill={active ? "currentColor" : "none"} />
    </button>
  )
}
function Details({
  event: e,
  date,
  saved,
  toggle,
}: {
  event: Item
  date: string
  saved: boolean
  toggle: () => void
}) {
  const [day, setDay] = useState(date)
  const [copied, setCopied] = useState(false)
  const dateText = e.ongoing
    ? "מ־" + dateLabel(e.start) + " · ללא תאריך סיום"
    : e.end
      ? dateLabel(e.start) + " – " + dateLabel(e.end)
      : days[toDate(e.start).getUTCDay()] + ", " + dateLabel(e.start)
  const israel = e.time ? timeUTC(e, e.time) : null
  const israelDay = israel?.toLocaleDateString("sv-SE", { timeZone: "Asia/Jerusalem" })
  const israelTime = israel?.toLocaleTimeString("he-IL", {
    timeZone: "Asia/Jerusalem",
    hour: "2-digit",
    minute: "2-digit",
  })
  const israelEnd = e.until
    ? timeUTC(e, e.until).toLocaleTimeString("he-IL", {
        timeZone: "Asia/Jerusalem",
        hour: "2-digit",
        minute: "2-digit",
      })
    : ""
  const designerPage = /milanofashionweek\.cameramoda\.it|londonfashionweek\.co\.uk|mrporter\.com/.test(
    e.official,
  )
  const [copyLink, setCopyLink] = useState("")
  const link = (url: string, name: string) => (
    <a className="resource" href={url} target="_blank" rel="noopener noreferrer">
      <span>{name}</span>
      <ExternalLink size={16} />
    </a>
  )
  return (
    <div className="details">
      <EventImage key={e.id} event={e} detail />
      <div className="padding">
        <div className="eyeline">
          {e.tag || categoryName[e.kind]}
          {e.language && <span>· {e.language === "es" ? "ספרדית" : "אנגלית"}</span>}
          {e.tentative && <strong>מועד זמני</strong>}
        </div>
        <h2 dir="auto">{e.title}</h2>
        {e.issue && <h3>גיליון {e.issue}</h3>}
        <div className="facts">
          <div>
            <CalendarDays />
            {dateText}
          </div>
          {e.time ? (
            <div>
              <Clock3 />
              <span>
                <bdi dir="ltr">
                  {e.time}
                  {e.until ? "–" + e.until : ""}
                </bdi>{" "}
                שעון מקומי ·{" "}
                <bdi dir="ltr">
                  {israelTime}
                  {israelEnd && "–" + israelEnd}
                </bdi>{" "}
                בישראל {israelDay !== e.start && israelDay ? "(" + dateLabel(israelDay, false) + ")" : ""}
              </span>
            </div>
          ) : (
            !e.end &&
            !e.ongoing && (
              <div>
                <Clock3 />
                {e.issue ? "לא פורסמה שעת יציאה" : "טרם פורסמה שעה"}
              </div>
            )
          )}
          <div>
            <MapPin />
            <span>
              {e.place}
              {e.venue && (
                <>
                  {" "}
                  · <bdi>{e.venue}</bdi>
                </>
              )}
            </span>
          </div>
        </div>
        <p>{e.description}</p>
        {e.tentative && (
          <p className="note">
            {e.issue
              ? "תאריך ההפצה משוער לפי לוח המגזין ועשוי להשתנות."
              : "המועד מופיע בלוח הראשוני ועשוי להשתנות. מומלץ לבדוק את העדכון האחרון אצל המארגנים."}
          </p>
        )}
        {(e.end || e.ongoing) && (
          <p className="note">לפני ביקור כדאי לבדוק את ימי הפעילות ושעות הפתיחה באתר הרשמי.</p>
        )}
        {e.kind === "show" && !e.vogue && <p className="note">סקירת Vogue לתצוגה הזו עדיין לא זמינה.</p>}
        <div className="links">
          {link(
            e.source,
            e.source === e.vogue
              ? e.kind === "show"
                ? "לסקירה ולתמונות ב־Vogue Runway"
                : e.tag === "חשיפת קולקציה"
                  ? "לגלריית הקולקציה ב־Vogue Runway"
                  : "לסיקור האירוע ב־Vogue"
              : e.issue
                ? e.tag?.includes("חשיפת")
                  ? "לכתבת השער"
                  : "מקור ותאריך יציאה"
                : e.kind === "show"
                  ? "לוח התצוגות והפרטים"
                  : e.tag === "סיור בתערוכה"
                    ? "פרטי הסיור והזמנה"
                    : e.kind === "special"
                      ? "לפרטים ולמקור התאריך"
                      : "פרטים ומועדים באתר הרשמי",
          )}
          {e.official !== e.source &&
            link(
              e.official,
              e.issue
                ? "לאתר המגזין"
                : e.tag === "סיור בתערוכה"
                  ? "לעמוד התערוכה"
                  : e.kind === "show" || e.id === "gucci-storia"
                    ? designerPage
                      ? "לעמוד המותג"
                      : "לאתר בית האופנה"
                    : "לאתר הרשמי",
            )}
          {e.vogue &&
            e.vogue !== e.source &&
            link(e.vogue, e.kind === "show" ? "לסקירה ולתמונות ב־Vogue Runway" : "לסיקור ב־Vogue")}
          {related[e.id]?.map(([id, title]) => (
            <a key={id} className="resource" href={"#event=" + id}>
              <span>{title}</span>
              <ChevronLeft size={17} />
            </a>
          ))}
          {e.kind === "show" &&
            !e.vogue &&
            (e.archive
              ? link(e.archive, "לארכיון המותג ב־Vogue Runway")
              : link(
                  "https://www.vogue.com/search?q=" + encodeURIComponent(e.title),
                  "לחיפוש המותג ב־Vogue",
                ))}
        </div>
        {(e.end || e.ongoing) && (
          <label className="visit">
            תאריך להוספה ליומן
            <input
              type="date"
              value={day}
              min={e.start}
              max={e.end}
              onChange={(ev) => setDay(ev.target.value)}
            />
          </label>
        )}
        <div className="actions">
          <button className="primary" disabled={!day || !intersects(e, day)} onClick={() => download(e, day)}>
            <CalendarPlus size={19} />
            הוספה ליומן
          </button>
          <Star title={e.title} active={saved} toggle={toggle} />
          <button
            className="icon"
            title="העתקת קישור"
            aria-label="העתקת קישור"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(location.href)
                setCopied(true)
                setTimeout(() => setCopied(false), 2500)
              } catch {
                setCopyLink(location.href)
              }
            }}
          >
            {copied ? <Check /> : <Link2 />}
          </button>
        </div>
        {copyLink && (
          <input aria-label="קישור לאירוע" readOnly onFocus={(ev) => ev.target.select()} value={copyLink} />
        )}
      </div>
    </div>
  )
}

type Props = {
  schedules: Item[]
  initial: Item[]
  date: string
  saved: string[]
  synced: boolean
  updated: string
}
export default function Calendar({ schedules, initial, date, saved, synced, updated }: Props) {
  const [today, setToday] = useState(date)
  const [events, setEvents] = useState(initial)
  const [weeks, setWeeks] = useState(schedules)
  const [scheduleId, setScheduleId] = useState("")
  const schedule = weeks.find((w) => w.id === scheduleId)
  const [last, setLast] = useState(updated)
  const [selectedMonth, setMonth] = useState(moveMonth(date, 0))
  const [selected, setSelected] = useState("")
  const [mode, setMode] = useState<Mode>("upcoming")
  const month = mode === "upcoming" ? moveMonth(schedule?.start || today, 0) : selectedMonth
  const [kind, setKind] = useState<Category | "">("")
  const [brand, setBrand] = useState("")
  const [special, setSpecial] = useState("")
  const [published, setPublished] = useState(false)
  const [place, setPlace] = useState("")
  const [favs, setFavs] = useState(saved)
  const [modal, setModal] = useState<Modal>(null)
  const [entry, setEntry] = useState<Entry | null>(null)
  const [grid, setGrid] = useState(false)
  const [query, setQuery] = useState("")
  const [draft, setDraft] = useState({ kind, place })
  const [limit, setLimit] = useState(10)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const main = useRef<HTMLElement>(null)
  const agenda = useRef<HTMLElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const bookmarked = events.filter((e) => favs.includes(e.id))
  const highlights = [/^Met Gala /i, /^Coachella /i].flatMap((pattern) => {
    const event = events.find(
      (e) => e.kind === "special" && pattern.test(e.title) && (e.end || e.start) >= today,
    )
    return event ? [event] : []
  })
  const brands = [
    "Rolling Stone",
    "ELLE",
    "Billboard",
    "Vogue",
    "GQ",
    "Harper’s Bazaar",
    "Esquire",
    "Cosmopolitan",
  ].filter((b) =>
    events.some(
      (e) => e.kind === "magazine" && e.title.toLowerCase().replaceAll("'", "’").includes(b.toLowerCase()),
    ),
  )
  const within = events.filter(
    (e) =>
      (!schedule || inWeek(e, schedule)) &&
      (!kind || e.kind === kind) &&
      (!place || e.place === place) &&
      (!published || !!e.photo) &&
      (!special || specialFilters[special].includes(e.tag || "")) &&
      (!brand || e.title.toLowerCase().replaceAll("'", "’").includes(brand.toLowerCase())),
  )
  const places = [
    ...new Set(events.filter((e) => !draft.kind || draft.kind === e.kind).map((e) => e.place)),
  ].sort((a, b) => a.localeCompare(b, "he"))
  const horizon = moveMonth(today, 13)
  const listItem = (event: Item, ref = today): Entry => ({
    event,
    date: intersects(event, ref) ? ref : event.start,
    active: event.start < ref && intersects(event, ref),
  })
  const future = within.filter((e) => e.start >= today && e.start < horizon).map((e) => listItem(e))
  const closing = within
    .filter((e) => e.start < today && e.end && e.end >= today)
    .map((e) => ({ event: e, date: e.end! }))
  const ongoing = within.filter((e) => e.start < today && intersects(e, today)).map((e) => listItem(e))
  const previous = within
    .filter((e) => !e.ongoing && (e.end || e.start) < today)
    .reverse()
    .map((e) => listItem(e))
  const endOfMonth = addDays(moveMonth(month, 1), -1)
  const rank = (a: Entry, b: Entry) =>
    (a.date + (a.event.time || "99")).localeCompare(b.date + (b.event.time || "99"))
  const isScoped = !!(kind || place || published)
  const entries = (): Entry[] => {
    if (mode === "saved") return bookmarked.filter((e) => within.includes(e)).map((e) => listItem(e))
    if (mode === "active") return ongoing
    if (mode === "day")
      return within
        .filter((e) => intersects(e, selected))
        .map((e) => listItem(e, selected))
        .sort((a, b) => Number(!!a.active) - Number(!!b.active))
    if (mode === "month") {
      return within
        .filter((e) => intersects(e, month, endOfMonth))
        .map((e) =>
          e.start < month && e.end && e.end <= endOfMonth ? { event: e, date: e.end } : listItem(e, month),
        )
        .sort((a, b) => Number(!!a.active) - Number(!!b.active) || rank(a, b))
    }
    if (published) return [...future, ...[...ongoing].reverse(), ...previous]
    if (isScoped && kind === "magazine")
      return [
        ...ongoing,
        ...future.filter((x) => x.event.photo),
        ...previous.filter((x) => x.event.photo),
        ...future.filter((x) => !x.event.photo),
        ...previous.filter((x) => !x.event.photo),
      ]
    if (isScoped) return [...ongoing, ...future, ...previous]
    return [...future, ...closing].sort(rank)
  }
  const rows = entries()
  const heading =
    mode === "saved"
      ? "אירועים שמורים"
      : mode === "active"
        ? "מתקיימים עכשיו"
        : mode === "day"
          ? dateLabel(selected)
          : mode === "month"
            ? "אירועי " + monthLabel(month)
            : kind
              ? categories[kind]
              : place || (published ? "גלריית תמונות" : "אירועים קרובים")
  const searchItems = events
    .map((e) => listItem(e))
    .filter((x) => match(x.event, query))
    .sort((a, b) => Number(!a.active && a.date < today) - Number(!b.active && b.date < today))
  function open(row: Entry) {
    setEntry(row)
    setModal("details")
    history.replaceState(null, "", "#event=" + row.event.id)
  }
  function close() {
    if (location.hash.startsWith("#event="))
      history.replaceState(null, "", location.pathname + location.search)
    setModal(null)
  }
  function jumpList(onlyMobile = false) {
    requestAnimationFrame(() => {
      if (matchMedia("(max-width: 800px)").matches) agenda.current?.scrollIntoView({ block: "start" })
      else if (!onlyMobile && main.current && main.current.getBoundingClientRect().top < 0)
        main.current.scrollIntoView({ block: "start" })
    })
  }
  function reset(k: Category | "" = "", next: Mode = "upcoming") {
    setMonth(moveMonth(today, 0))
    setSelected("")
    setKind(k)
    setScheduleId("")
    setBrand("")
    setSpecial("")
    setPublished(false)
    setPlace("")
    setMode(next)
    close()
    setLimit(10)
    setGrid(false)
    if (k || next !== "upcoming") jumpList()
  }
  function selectWeek(w: Item) {
    reset("show")
    setScheduleId(w.id)
    setMonth(moveMonth(w.start, 0))
  }
  function pick(d: string) {
    if (schedule && !intersects(schedule, d)) setScheduleId("")
    setMonth(moveMonth(d, 0))
    setSelected(d === selected ? "" : d)
    setMode(d === selected ? "month" : "day")
    setLimit(10)
    jumpList(true)
  }
  function toMonth(m: string) {
    setScheduleId("")
    setMonth(m)
    setSelected("")
    setMode("month")
    setLimit(10)
    close()
  }
  function openSearch() {
    setQuery("")
    setModal("search")
    setTimeout(() => searchRef.current?.focus(), 80)
  }
  async function toggle(id: string) {
    if (busy) return
    const next = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id]
    setFavs(next)
    setBusy(true)
    setError("")
    try {
      if (synced) {
        const res = await fetch("/api/saved", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(next),
        })
        if (!res.ok) throw Error()
      } else localStorage.setItem("mode-favourites", JSON.stringify(next))
    } catch {
      setFavs(favs)
      setError("השמירה נכשלה. נסו שוב.")
      setTimeout(() => setError(""), 3500)
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    function locate() {
      const e = initial.find((e) => location.hash === "#event=" + e.id)
      if (e) {
        const ref = nowInIsrael()
        setEntry({ event: e, date: intersects(e, ref) ? ref : e.start })
        setModal("details")
      }
    }
    const hydrate = requestAnimationFrame(() => {
      if (!synced) {
        try {
          const stored = JSON.parse(localStorage.getItem("mode-favourites") || "[]")
          if (Array.isArray(stored)) setFavs(stored)
        } catch {}
      }
      locate()
    })
    const tick = async () => {
      if (document.hidden) return
      setToday(nowInIsrael())
      try {
        const r = await fetch("/api/events", { cache: "no-store" })
        if (r.ok) {
          const feed = (await r.json()) as { events: Item[]; weeks: Item[]; updated: string }
          setEvents(feed.events)
          setWeeks(feed.weeks)
          setLast(feed.updated)
        }
      } catch {
        /* Keep the loaded edition available while offline. */
      }
    }
    const interval = setInterval(tick, 900000)
    window.addEventListener("hashchange", locate)
    document.addEventListener("visibilitychange", tick)
    return () => {
      cancelAnimationFrame(hydrate)
      clearInterval(interval)
      window.removeEventListener("hashchange", locate)
      document.removeEventListener("visibilitychange", tick)
    }
  }, [initial, synced])
  function nav() {
    return (
      <>
        <button className={!kind && mode !== "saved" ? "active" : ""} onClick={() => reset()}>
          כל האירועים
        </button>
        <button className={schedule ? "active" : ""} onClick={() => setModal("weeks")}>
          לפי שבוע אופנה
        </button>
        {sections.map((k) => (
          <button key={k} className={kind === k && !schedule ? "active" : ""} onClick={() => reset(k)}>
            {categories[k]}
          </button>
        ))}
      </>
    )
  }
  function card(r: Entry) {
    const { event: e, date: d } = r
    const localSlot = e.kind === "show" && !e.photo && e.time
    const israelClock = (t: string) =>
      timeUTC(e, t).toLocaleTimeString("he-IL", {
        timeZone: "Asia/Jerusalem",
        hour: "2-digit",
        minute: "2-digit",
      })
    const end = e.end === d && e.start < d
    return (
      <article className="event" key={e.id}>
        <button className="summary" onClick={() => open(r)}>
          <span className={"datebox" + (d === today && !r.active ? " red" : "")}>
            {r.active && !end ? <CalendarDays size={25} /> : <b>{d.slice(-2)}</b>}
            <span>{r.active && !end ? "במהלך" : months[+d.slice(5, 7) - 1]}</span>
            {r.active && !end && <span>החודש</span>}
            {!r.active && d.slice(0, 4) !== today.slice(0, 4) && <small>{d.slice(0, 4)}</small>}
          </span>
          <EventImage event={e} />
          <span className="copy">
            <span className="type">
              {e.tag || categoryName[e.kind]}
              {end
                ? " · יום אחרון"
                : r.active
                  ? " · מתמשך"
                  : e.issue
                    ? " · " + e.issue + (e.tentative ? " · מועד משוער" : "")
                    : e.tentative
                      ? " · מועד זמני"
                      : ""}
            </span>
            <span className="title" dir="auto">
              {e.title}
            </span>
            <span className="meta">
              <span>
                <MapPin />
                {e.place}
              </span>
              {e.language && <span>{e.language === "en" ? "אנגלית" : "ספרדית"}</span>}
              {e.time && (
                <span>
                  <Clock3 />
                  <bdi dir="ltr">
                    {localSlot ? israelClock(e.time) : e.time}
                    {e.until ? "–" + (localSlot ? israelClock(e.until) : e.until) : ""}
                  </bdi>
                  {localSlot ? " בישראל" : ""}
                </span>
              )}
              {!e.time && e.kind === "show" && (
                <span>
                  <Clock3 />
                  שעה טרם פורסמה
                </span>
              )}
              {!e.time && e.end && !end && <span>עד {dateLabel(e.end, false)}</span>}
            </span>
          </span>
        </button>
        <Star active={favs.includes(e.id)} toggle={() => toggle(e.id)} title={e.title} />
      </article>
    )
  }
  return (
    <>
      <SiteHeader
        page="/"
        reset={() => {
          reset()
          scrollTo(0, 0)
        }}
      >
        <button className="icon mobilemenu" aria-label="תפריט" onClick={() => setModal("menu")}>
          <Menu />
        </button>
        <div className="tools">
          <button className="icon" aria-label="חיפוש" onClick={openSearch}>
            <Search size={23} />
          </button>
          <i />
          <button
            className={"saved" + (mode === "saved" ? " active" : "")}
            aria-label="אירועים שמורים"
            onClick={() => (mode === "saved" ? reset() : reset("", "saved"))}
          >
            <Bookmark size={21} fill={mode === "saved" ? "currentColor" : "none"} />
            <span>שמורים{bookmarked.length ? " (" + bookmarked.length + ")" : ""}</span>
          </button>
        </div>
      </SiteHeader>
      <nav className="calendarNav" aria-label="קטגוריות">
        {nav()}
      </nav>
      <div className="hero">
        <div className="wrap">
          <div className="kicker" dir="ltr">
            FASHION CALENDAR
          </div>
          <h1>לוח האופנה</h1>
          <p>תצוגות, מגזינים ותערוכות מרחבי העולם</p>
        </div>
      </div>
      {highlights.length > 0 && (
        <div className="wrap highlights">
          <strong>אירועים בולטים</strong>
          {highlights.map((e) => (
            <button key={e.id} onClick={() => open(listItem(e))}>
              <bdi dir="ltr">{e.title.replace(/ · Weekend [12]$/, "")}</bdi>
              <span>
                {dateLabel(e.start, false)}
                {e.title.includes("Weekend") ? " · סופ״ש " + e.title.slice(-1) : ""}
              </span>
            </button>
          ))}
          <button className="goSpecial" onClick={() => reset("special")}>
            לכל המיוחדים
            <ChevronLeft size={16} />
          </button>
        </div>
      )}
      <main ref={main} className="wrap">
        <aside>
          <DatePanel
            today={today}
            month={month}
            selected={selected}
            items={within}
            choose={pick}
            reset={() => reset()}
            jump={() => setModal("month")}
            change={toMonth}
          />
          <button className="quick" onClick={() => reset("", "active")}>
            <span>מתקיימים עכשיו</span>
            <small>{countLabel(events.filter((e) => e.start < today && intersects(e, today)).length)}</small>
            <ChevronLeft size={18} />
          </button>
          <button
            className="quick gallery"
            onClick={() => {
              reset()
              setPublished(true)
              setGrid(true)
              jumpList()
            }}
          >
            <span>גלריית תמונות</span>
            <small>{countLabel(events.filter((e) => e.photo).length)}</small>
            <ChevronLeft size={18} />
          </button>
        </aside>
        <section ref={agenda} className="agenda" aria-label="רשימת אירועים">
          <div className="heading">
            <h2 aria-live="polite">{heading}</h2>
            <div className="controls">
              <button
                className={"filter" + (isScoped ? " enabled" : "")}
                onClick={() => {
                  setDraft({ kind, place })
                  setModal("filter")
                }}
              >
                <SlidersHorizontal size={17} />
                סינון
              </button>
              <i />
              <button
                className="icon"
                aria-label="תצוגת רשימה"
                aria-pressed={!grid}
                onClick={() => setGrid(false)}
              >
                <List size={22} />
              </button>
              <button
                className="icon"
                aria-label="תצוגת רשת"
                aria-pressed={grid}
                onClick={() => setGrid(true)}
              >
                <LayoutGrid size={20} />
              </button>
            </div>
          </div>
          {kind === "show" && (
            <div className="scope">
              <button onClick={() => setModal("weeks")}>
                <CalendarDays size={17} />
                <span>
                  {schedule ? (
                    <>
                      <bdi>{schedule.title}</bdi> · {dateLabel(schedule.start, false)}
                    </>
                  ) : (
                    "בחירה לפי שבוע אופנה"
                  )}
                </span>
                <ChevronDown size={16} />
              </button>
              {schedule && (
                <button onClick={() => reset("show")}>
                  <X size={16} />
                  כל התצוגות
                </button>
              )}
            </div>
          )}
          {kind === "special" && (
            <div className="editions" role="group" aria-label="סוג האירוע">
              {["", ...Object.keys(specialFilters)].map((name) => (
                <button
                  key={name}
                  aria-pressed={special === name}
                  onClick={() => {
                    setSpecial(name)
                    setLimit(10)
                  }}
                >
                  {name || "הכול"}
                </button>
              ))}
            </div>
          )}
          {kind === "magazine" && (
            <div className="editions" role="group" aria-label="בחירת מגזין">
              {["", ...brands].map((b) => (
                <button
                  key={b}
                  aria-pressed={brand === b}
                  onClick={() => {
                    setBrand(b)
                    setLimit(10)
                  }}
                >
                  {b || "הכול"}
                </button>
              ))}
            </div>
          )}
          {(mode !== "upcoming" || isScoped) && (
            <div className="status">
              <span>
                {countLabel(rows.length)}
                {place && heading !== place ? " · " + place : ""}
                {kind && heading !== categories[kind] ? " · " + categories[kind] : ""}
                {kind && (
                  <button
                    className="photoToggle"
                    aria-pressed={published}
                    onClick={() => {
                      setPublished(!published)
                      setLimit(10)
                    }}
                  >
                    {published ? <Check size={15} /> : null}
                    {kind === "magazine" ? "עם שער בלבד" : "עם תמונה בלבד"}
                  </button>
                )}
              </span>
              <button onClick={() => reset()}>
                <X size={15} />
                חזרה לכל האירועים
              </button>
            </div>
          )}
          <div className={grid ? "tiles" : ""}>{rows.slice(0, limit).map(card)}</div>
          {!rows.length && (
            <div className="empty">
              {schedule && !events.some((e) => inWeek(e, schedule)) ? (
                <>
                  <CalendarDays />
                  <h3>פירוט התצוגות עדיין לא זמין</h3>
                  <p>
                    {dateLabel(schedule.start)} – {dateLabel(schedule.end!)}
                  </p>
                  <a href={schedule.source} target="_blank" rel="noopener noreferrer">
                    ללוח הרשמי <ExternalLink size={14} />
                  </a>
                </>
              ) : mode === "saved" ? (
                <>
                  <Bookmark />
                  <h3>אין כאן אירועים שמורים</h3>
                  <p>לחיצה על סימן השמירה לצד אירוע תוסיף אותו לכאן.</p>
                </>
              ) : (
                <>
                  <CalendarDays />
                  <h3>לא נמצאו אירועים</h3>
                  <p>אפשר לבחור תאריך אחר או לחזור לרשימה המלאה.</p>
                </>
              )}
              <button className="primary" onClick={() => reset()}>
                לכל האירועים
              </button>
            </div>
          )}
          {rows.length > limit && (
            <button className="more" onClick={() => setLimit(limit + 10)}>
              אירועים נוספים
              <ChevronDown size={17} />
            </button>
          )}
        </section>
      </main>
      <footer>
        <div className="wrap">
          <strong dir="ltr">
            MODE
            <i />
          </strong>
          <span>
            עדכון אחרון{" "}
            {dateLabel(new Date(last).toLocaleDateString("sv-SE", { timeZone: "Asia/Jerusalem" }))} · השעות
            לפי זמן מקומי · מקורות התמונות בכרטיסי האירועים
          </span>
        </div>
      </footer>
      {modal === "weeks" && (
        <Dialog label="בחירת שבוע אופנה" close={close}>
          <div className="padding">
            <h2>בחירת שבוע אופנה</h2>
            <p className="note">בחרו עיר ועונה להצגת לוח המותגים.</p>
            <div className="weeklist">
              {weeks
                .filter((w) => !w.end || w.end >= today)
                .concat(weeks.filter((w) => w.end && w.end < today).reverse())
                .map((w) => {
                  const shows = events.filter((e) => inWeek(e, w))
                  return (
                    <button key={w.id} aria-pressed={scheduleId === w.id} onClick={() => selectWeek(w)}>
                      <span>
                        <b dir="auto">{w.title}</b>
                        <small>
                          {dateLabel(w.start, false)} – {dateLabel(w.end || w.start)}
                        </small>
                      </span>
                      <span className="groupcount">
                        {shows.length ? countLabel(shows.length) : "ממתין לפירוט"}
                        {shows.length > 0 && !shows.some((e) => e.time) && <small>טרם פורסמו שעות</small>}
                      </span>
                      <ChevronLeft size={18} />
                    </button>
                  )
                })}
            </div>
          </div>
        </Dialog>
      )}
      {modal === "menu" && (
        <Dialog label="תפריט" close={close}>
          <div className="padding mobile-nav">{nav()}</div>
        </Dialog>
      )}
      {modal === "month" && (
        <Dialog label="בחירת חודש" close={close}>
          <div className="padding">
            <h2>בחירת חודש</h2>
            <div className="monthlist">
              {Array.from(
                { length: (+today.slice(0, 4) - 2026) * 12 + Number(today.slice(5, 7)) + 9 },
                (_, i) => {
                  const d = moveMonth("2026-04-01", i)
                  return (
                    <button key={d} aria-pressed={d === month} onClick={() => toMonth(d)}>
                      {monthLabel(d)}
                    </button>
                  )
                },
              )}
            </div>
          </div>
        </Dialog>
      )}
      {modal === "details" && entry && (
        <Dialog key={entry.event.id} label={entry.event.title} close={close}>
          <Details
            event={entry.event}
            date={entry.date}
            saved={favs.includes(entry.event.id)}
            toggle={() => toggle(entry.event.id)}
          />
          {error && <div className="error">{error}</div>}
        </Dialog>
      )}
      {modal === "filter" && (
        <Dialog label="סינון אירועים" close={close}>
          <div className="padding">
            <h2>סינון אירועים</h2>
            <h3>סוג אירוע</h3>
            <div className="options">
              {(["", ...sections] as (Category | "")[]).map((k) => (
                <button
                  key={k}
                  aria-pressed={k === draft.kind}
                  onClick={() => setDraft({ kind: k, place: "" })}
                >
                  {k ? categories[k] : "הכול"}
                </button>
              ))}
            </div>
            <h3 id="loc">מיקום</h3>
            <div className="select">
              <Globe2 size={19} />
              <select
                aria-labelledby="loc"
                value={draft.place}
                onChange={(ev) => setDraft({ ...draft, place: ev.target.value })}
              >
                <option value="">כל העולם</option>
                {places.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
              <ChevronDown size={17} />
            </div>
            <div className="actions">
              <button
                className="primary"
                onClick={() => {
                  setScheduleId("")
                  setKind(draft.kind)
                  setBrand("")
                  setSpecial("")
                  setPublished(false)
                  setPlace(draft.place)
                  setLimit(10)
                  close()
                }}
              >
                הצגת אירועים
              </button>
              <button onClick={() => setDraft({ kind: "", place: "" })}>ניקוי סינון</button>
            </div>
          </div>
        </Dialog>
      )}
      {modal === "search" && (
        <Dialog label="חיפוש" close={close} wide>
          <div className="padding">
            <h2>חיפוש אירועים</h2>
            <div className="search">
              <Search />
              <input
                ref={searchRef}
                type="search"
                aria-label="חיפוש אירועים"
                placeholder="שם אירוע, מותג, מגזין או עיר"
                value={query}
                onChange={(ev) => setQuery(ev.target.value)}
              />
            </div>

            <div className="results">
              {(query
                ? searchItems
                : [
                    ...highlights.map((e) => listItem(e)),
                    ...searchItems
                      .filter((e) => e.date >= today && !e.active && !highlights.includes(e.event))
                      .slice(0, 4),
                    ...searchItems.filter((e) => e.active && !highlights.includes(e.event)).slice(0, 3),
                  ]
              ).map((r) => (
                <button key={r.event.id} onClick={() => open(r)}>
                  <EventImage event={r.event} />
                  <span>
                    <b dir="auto">{r.event.title}</b>
                    <small>
                      {r.active ? "מתקיים כעת" : dateLabel(r.date)} · {r.event.place}{" "}
                      {r.event.time ? " · " + r.event.time : ""}
                    </small>
                  </span>
                  <ChevronLeft />
                </button>
              ))}
            </div>
            {!searchItems.length && <p>לא נמצאו תוצאות. אפשר לנסות שם אחר בעברית או באנגלית.</p>}
          </div>
        </Dialog>
      )}
      {error && (
        <div role="alert" className="error">
          {error}
        </div>
      )}
    </>
  )
}
