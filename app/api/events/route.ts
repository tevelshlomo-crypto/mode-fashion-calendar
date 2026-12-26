import { z } from "zod/v4"
import { env } from "cloudflare:workers"
import { events } from "../../data"
import { photoTypes, categories } from "../../model"
export const dynamic = "force-dynamic"
const id = z.string().regex(/^[a-z0-9-]{1,100}$/)
const link = z.url({ protocol: /^https$/ }).max(1500)
const short = z.string().trim().min(1).max(180)
function validZone(zone: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone })
    return true
  } catch {
    return false
  }
}
const item = z
  .strictObject({
    id,
    kind: z.enum(categoriesKey()),
    title: short,
    place: short,
    venue: short.optional(),
    language: z.enum(["en", "es"]).optional(),
    photo: z
      .strictObject({
        file: z
          .string()
          .regex(/^\/media\/[a-z0-9-]+\.webp$/)
          .optional(),
        type: z.enum(photoTypes),
        credit: short,
        page: link,
        url: link,
      })
      .optional(),
    start: z.iso.date(),
    end: z.iso.date().optional(),
    ongoing: z.boolean().optional(),
    tentative: z.boolean().optional(),
    time: z.iso.time({ precision: -1 }).optional(),
    until: z.iso.time({ precision: -1 }).optional(),
    zone: short.optional(),
    description: z.string().trim().min(10).max(1600),
    source: link,
    official: link,
    vogue: link.optional(),
    archive: link.regex(/^https:\/\/www\.vogue\.com\/fashion-shows\/designer\/[\w-]+\/?$/).optional(),
    issue: short.optional(),
    tag: short.optional(),
  })
  .refine(
    (e) =>
      (e.kind !== "week" || !!e.end) &&
      (e.kind !== "show" || (!e.end && !e.ongoing && !/fashion week/i.test(e.title))) &&
      (!e.end || (!e.ongoing && e.end >= e.start)) &&
      (!e.until || (!!e.time && e.until > e.time)) &&
      (!e.time || (!!e.zone && validZone(e.zone))) &&
      (e.kind !== "magazine" || (!!e.issue && !!e.language && (!e.photo || e.photo.type === "cover"))) &&
      (!e.photo || e.photo.type !== "cover" || e.kind === "magazine"),
    { message: "Check dates, zone, time, issue, language and photo" },
  )
function categoriesKey() {
  return Object.keys(categories) as [keyof typeof categories, ...(keyof typeof categories)[]]
}
const body = z.strictObject({
  upsert: z.array(item).max(40).default([]),
  remove: z.array(id).max(20).default([]),
})
export async function GET() {
  return Response.json(await events(), { headers: { "Cache-Control": "private, no-store" } })
}
export async function POST(req: Request) {
  if (
    req.headers.get("x-mode-editor") !== "scheduled" ||
    req.headers.has("origin") ||
    req.headers.has("oai-authenticated-user-id") ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return Response.json({ error: "Service access required" }, { status: 403 })
  const db = env.DB!
  const key = req.headers.get("x-mode-key")
  const now = new Date().toISOString()
  const denied = () => Response.json({ error: "Service access required" }, { status: 403 })
  // No secret is served by the application. Only the owner can read the current
  // challenge through the Sites control plane. Preparing cannot reset an active key.
  if (!key && req.headers.get("x-mode-prepare") === "1") {
    const expiry = new Date(Date.now() + 10 * 60 * 1000).toISOString()
    await db
      .prepare(
        "INSERT INTO editor_challenge (slot,value,expires) VALUES ('feed',?,?) ON CONFLICT(slot) DO UPDATE SET value=excluded.value,expires=excluded.expires WHERE editor_challenge.expires<=?",
      )
      .bind(crypto.randomUUID(), expiry, now)
      .run()
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } })
  }
  if (!key || !z.uuid().safeParse(key).success) return denied()
  const authorized = await db
    .prepare("SELECT 1 AS ok FROM editor_challenge WHERE slot='feed' AND value=? AND expires>?")
    .bind(key, now)
    .first()
  if (!authorized) return denied()
  const parsed = body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: parsed.error.issues }, { status: 400 })
  const { upsert, remove } = parsed.data
  const entries = [
    ...upsert.map((e) => ({ id: e.id, payload: JSON.stringify(e) })),
    ...remove.map((id) => ({ id, payload: null })),
  ]
  if (!entries.length || new Set(entries.map((e) => e.id)).size !== entries.length)
    return Response.json({ error: "Expected one change per ID" }, { status: 400 })
  const time = new Date().toISOString()
  const stmt = db.prepare(
    "INSERT INTO fashion_edits (id,payload,updated) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload, updated=excluded.updated",
  )
  await db.batch(entries.map((e) => stmt.bind(e.id, e.payload, time)))
  return Response.json({ ids: entries.map((e) => e.id), updated: time })
}
