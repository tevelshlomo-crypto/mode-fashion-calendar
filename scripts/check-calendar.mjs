import { build } from "esbuild"
import assert from "node:assert/strict"
import { existsSync } from "node:fs"
const { outputFiles } = await build({
  stdin: {
    contents: "export * from './app/edition';export * from './app/model';export * from './app/invite'",
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
})
const { seed, inWeek, photoTypes, eligible, intersects, marked, timeUTC, ics, moveMonth, addDays } = await import(
  "data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64")
)
assert.equal(new Set(seed.map((x) => x.id)).size, seed.length)
for (const e of seed) {
  assert(eligible(e), e.id)
  if (e.photo) {
    assert(photoTypes.includes(e.photo.type) && existsSync("public" + e.photo.file), e.id)
    for (const url of [e.photo.page, e.photo.url]) assert.equal(new URL(url).protocol, "https:", e.id)
    assert.equal(e.kind === "magazine", e.photo.type === "cover", e.id)
  }
  if (e.start <= "2026-12-26") assert(e.photo, e.id)

  assert(intersects(e, e.start))
  if (e.end) assert(intersects(e, e.end) && !intersects(e, addDays(e.end, 1)))
  for (const url of [e.source, e.official, e.vogue].filter(Boolean))
    assert.equal(new URL(url).protocol, "https:")
  if (e.kind === "magazine") assert(e.issue)
  const data = ics(e, e.start)
  assert(!data.split("\r\n").some((line) => Buffer.byteLength(line) > 75))
  assert(data.includes("DTSTART") && data.includes("END:VCALENDAR"))
  if (e.time) assert(e.zone && Number.isFinite(+timeUTC(e, e.time)))
}
assert(!eligible({ kind: "magazine", language: "ja" }))
assert(!eligible({ kind: "magazine" }))
assert(eligible({ kind: "exhibition", place: "יפן" }))
for (const name of ["Billboard", "Rolling Stone", "ELLE"])
  assert(
    seed.some((e) => e.kind === "magazine" && e.title.includes(name) && e.photo),
    name,
  )
const tour = seed.find((x) => x.id === "rafael-tour-26")
assert(ics(tour, tour.start).includes("DTSTART:20261226T110000Z"))
assert(ics(tour, tour.start).includes("DTEND:20261226T120000Z"))
assert.equal(moveMonth("2026-12-31", 1), "2027-01-01")
assert.equal(addDays("2028-02-28", 1), "2028-02-29")
assert.equal(
  timeUTC({ start: "2027-06-25", zone: "Europe/Paris" }, "13:00").toISOString(),
  "2027-06-25T11:00:00.000Z",
)
for (let i = 0; i <= 12; i++) {
  const month = moveMonth("2026-12-01", i).slice(0, 7)
  assert(
    seed.some((e) => e.start.startsWith(month)),
    month,
  )
}
console.log(
  seed.length +
    " events verified along with images, calendar boundaries, UTC conversion and iCalendar output.",
)

const shows = seed.filter((e) => e.kind === "show")
for (const e of shows) {
  assert(!e.end && !/fashion week/i.test(e.title), e.id)
  assert(e.official !== e.source, e.id)
  if (e.archive) assert(e.archive.startsWith("https://www.vogue.com/fashion-shows/designer/"))
  if (e.start < "2026-12-26") assert(e.time && e.photo && e.vogue?.includes("vogue.com/fashion-shows/"), e.id)
}
for (const [id, minimum] of Object.entries({
  "mfw-men-01-15": 68,
  "pfw-men-01-19": 68,
  "couture-01-25": 32,
  berlin: 25,
  cphfw: 26,
  "london-aw": 67,
})) {
  const week = seed.find((e) => e.id === id)
  const lineup = shows.filter((e) => inWeek(e, week))
  assert(lineup.length >= minimum, id)
  if (id !== "london-aw")
    assert(
      lineup.every((e) => e.time && e.zone),
      id,
    )
  assert.equal(new Set(lineup.map((e) => [e.start, e.time, e.title].join("|"))).size, lineup.length, id)
}


for (const id of ["met-gala", "coachella-2027-w1", "coachella-2027-w2", "amfar-cannes-2027"]) {
  const event = seed.find((e) => e.id === id)
  assert.equal(event?.kind, "special", id)
  if (event.end) {
    for (let day = event.start; day <= event.end; day = addDays(day, 1)) assert(marked(event, day), id)
    assert(!marked(event, addDays(event.end, 1)), id)
  }
}
assert.equal(seed.find((e) => e.id === "met-gala-2026")?.photo?.type, "photo")
