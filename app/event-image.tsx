"use client"
import { useState } from "react"
import { BookOpen, ImageOff, Expand, Minimize2 } from "lucide-react"
import type { EventItem } from "./model"

const captions = {
  photo: "צילום מהאירוע",
  exhibit: "פריט מהתערוכה",
  collection: "צילום מהקולקציה",
  cover: "שער הגיליון",
  art: "פרסום רשמי של האירוע",
}

export default function EventImage({ event: e, detail = false }: { event: EventItem; detail?: boolean }) {
  const [failed, setFailed] = useState("")
  const [large, setLarge] = useState(false)
  const photo = e.photo
  const src = photo?.file && failed !== photo.file ? photo.file : photo?.url
  if (!photo || !src || failed === photo.url) {
    if (!photo && e.kind === "show" && !detail)
      return (
        <span className="frame showSlot" aria-hidden="true">
          <strong dir="ltr">{e.time || "—"}</strong>
          <span>{e.time ? "שעון מקומי" : "ממתין לשעה"}</span>
        </span>
      )
    const label = photo
      ? "התמונה אינה זמינה"
      : e.kind === "magazine"
        ? "השער טרם זמין"
        : e.kind === "show"
          ? "עדיין אין צילום מהתצוגה"
          : "טרם זמין צילום"
    return (
      <span className="frame pending">
        {e.kind === "magazine" ? <BookOpen /> : <ImageOff />}
        <span>{label}</span>
      </span>
    )
  }
  const alt = captions[photo.type] + " · " + e.title + (e.issue ? " · " + e.issue : "")
  const image = (
    <img
      src={src}
      referrerPolicy="no-referrer"
      loading={detail ? "eager" : "lazy"}
      alt={detail ? alt : ""}
      onError={() => setFailed(src)}
    />
  )
  if (!detail)
    return <span className={"frame " + photo.type + (e.kind === "show" ? " catwalk" : "")}>{image}</span>
  return (
    <figure className={"original" + (large ? " expanded" : "")}>
      <button
        className="enlarge"
        onClick={() => setLarge(!large)}
        aria-pressed={large}
        aria-label={large ? "הקטנת התמונה" : "הגדלת התמונה"}
      >
        {image}
        <span>{large ? <Minimize2 size={17} /> : <Expand size={17} />}</span>
      </button>
      <figcaption>
        {captions[photo.type]} ·{" "}
        <a href={photo.page} target="_blank" rel="noopener noreferrer">
          <bdi>{photo.credit}</bdi>
        </a>
      </figcaption>
    </figure>
  )
}
