import { env } from "cloudflare:workers"
import { markets, maxUpload, type Market } from "../../shopping/offers"
import { findOffers, SearchError } from "./lens"
export const dynamic = "force-dynamic"
const result = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  })

async function allowed(req: Request, key: string) {
  const db = env.DB
  if (!db) return false
  const client =
    req.headers.get("cf-connecting-ip") || req.headers.get("oai-authenticated-user-id") || "shared"
  const period = Math.floor(Date.now() / 60000)
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode([period, client, key].join("|")),
  )
  const id = Array.from(new Uint8Array(bytes).slice(0, 16), (n) => n.toString(16).padStart(2, "0")).join("")
  const [, usage] = await db.batch([
    db.prepare("DELETE FROM shop_limits WHERE period < ?").bind(period - 2),
    db
      .prepare(
        "INSERT INTO shop_limits (id, period, used) VALUES (?, ?, 1) ON CONFLICT(id) DO UPDATE SET used = used + 1 WHERE used < 5 RETURNING used",
      )
      .bind(id, period),
  ])
  return usage.results.length > 0
}

export async function POST(req: Request) {
  const source = req.headers.get("origin")
  if ((source && new URL(req.url).origin !== source) || req.headers.get("sec-fetch-site") === "cross-site")
    return result({ error: "origin" }, 403)
  const key = env.SERPAPI_KEY?.trim()
  if (!key) return result({ error: "unavailable" }, 503)
  if (req.headers.get("content-type") !== "image/jpeg") return result({ error: "image" }, 415)
  const length = req.headers.get("content-length")
  if (!req.body || (length !== null && (!Number.isInteger(+length) || +length < 24 || +length > maxUpload)))
    return result({ error: "image" }, 413)
  const market = req.headers.get("x-market") || "il"
  if (!Object.hasOwn(markets, market)) return result({ error: "market" }, 400)
  let hint = ""
  try {
    hint = decodeURIComponent(req.headers.get("x-product") || "").trim()
  } catch {
    return result({ error: "query" }, 400)
  }
  if (hint.length > 90) return result({ error: "query" }, 400)
  try {
    const reader = req.body.getReader()
    const buffer = new Uint8Array(maxUpload)
    let size = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (size + value.byteLength > maxUpload) {
        await reader.cancel()
        return result({ error: "image" }, 413)
      }
      buffer.set(value, size)
      size += value.byteLength
    }
    const bytes = buffer.subarray(0, size)
    if (
      size < 24 ||
      (length !== null && size !== +length) ||
      bytes[0] !== 255 ||
      bytes[1] !== 216 ||
      bytes[2] !== 255 ||
      bytes.at(-2) !== 255 ||
      bytes.at(-1) !== 217
    )
      return result({ error: "image" }, 400)
    if (!(await allowed(req, key))) return result({ error: "limit" }, 429)
    const offers = await findOffers(new Blob([bytes], { type: "image/jpeg" }), market as Market, hint, key)
    return result({ offers })
  } catch (err) {
    if (err instanceof SearchError && err.status === 429) return result({ error: "quota" }, 429)
    return result({ error: "service" }, 502)
  }
}
