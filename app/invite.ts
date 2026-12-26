import { type EventItem, addDays, timeUTC } from "./model"
function clean(str: string) {
  return str
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/[,;]/g, (m) => "\\" + m)
}
function fold(line: string) {
  const enc = new TextEncoder()
  let out = "",
    width = 0
  for (const letter of line) {
    const len = enc.encode(letter).length
    if (width + len > 75) {
      out += "\r\n "
      width = 1
    }
    width += len
    out += letter
  }
  return out
}
const zulu = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d+Z/, "Z")
export function ics(e: EventItem, date: string) {
  const day = e.end || e.ongoing ? date : e.start
  const timing = e.time
    ? ["DTSTART:" + zulu(timeUTC(e, e.time)), ...(e.until ? ["DTEND:" + zulu(timeUTC(e, e.until))] : [])]
    : [
        "DTSTART;VALUE=DATE:" + day.replaceAll("-", ""),
        "DTEND;VALUE=DATE:" + addDays(day, 1).replaceAll("-", ""),
      ]
  const title = e.title + (e.issue ? " · " + e.issue : "")
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MODE//Fashion Calendar//HE",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:" + e.id + "-" + day + "@mode-calendar",
    "DTSTAMP:" + zulu(new Date()),
    ...timing,
    "SUMMARY:" + clean(title),
    "LOCATION:" + clean([e.venue, e.place].filter(Boolean).join(", ")),
    "DESCRIPTION:" +
      clean(e.description + "\n" + [...new Set([e.source, e.official, e.vogue].filter(Boolean))].join("\n")),
    "URL:" + e.source,
    "STATUS:" + (e.tentative ? "TENTATIVE" : "CONFIRMED"),
    "TRANSP:TRANSPARENT",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n")
}
export function download(e: EventItem, date: string) {
  const anchor = document.createElement("a")
  anchor.href = URL.createObjectURL(new Blob([ics(e, date)], { type: "text/calendar;charset=utf-8" }))
  anchor.download = "MODE-" + e.id + ".ics"
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(anchor.href), 30000)
}
