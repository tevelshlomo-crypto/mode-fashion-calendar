import { z } from "zod/v4"
import type { Market, Offer } from "../../shopping/offers"

const optionalNumber = z.number().finite().nullish().catch(undefined)
const row = z.object({
  title: z.string().trim().min(1).max(550),
  source: z.string().trim().min(1).max(130),
  link: z.string().max(4096),
  thumbnail: z.string().max(1600).optional().catch(undefined),
  price: z.object({
    value: z.string().trim().max(65).optional(),
    currency: z.string().trim().max(12).optional(),
    extracted_value: z.number().finite().positive(),
  }),
  rating: optionalNumber,
  reviews: optionalNumber,
  in_stock: z.boolean().optional().catch(undefined),
})

function webUrl(s: string) {
  try {
    const url = new URL(s)
    if (url.protocol !== "https:" || url.username || url.password || url.port || !url.hostname.includes("."))
      return
    return url
  } catch {
    return
  }
}

export function offersFromMatches(matches: unknown[]): Offer[] {
  const offers: Offer[] = []
  const seen = new Set<string>()
  for (const match of matches) {
    const parsed = row.safeParse(match)
    if (!parsed.success) continue
    const item = parsed.data
    const url = webUrl(item.link)
    if (
      !url ||
      item.in_stock === false ||
      /(^|\.)(google\.[a-z.]+|googleusercontent\.com|serpapi\.com|gstatic\.com|youtu\.be|youtube\.com|pinterest\.[a-z.]+|instagram\.com|tiktok\.com|facebook\.com)$/i.test(
        url.hostname,
      )
    )
      continue
    const amount = item.price.extracted_value
    const value = item.price.value?.replace(/\*+$/, "").trim() || ""
    const currency = item.price.currency || value.match(/(?:US\$|CA\$|AU\$|[A-Z]{3}|[$€£₪¥₹₩])/u)?.[0]
    if (!currency || !/[a-zA-Z\p{Sc}]/u.test(currency)) continue
    const price =
      /\d/.test(value) && (value.includes(currency) || /\p{Sc}/u.test(value))
        ? value
        : amount + " " + currency
    const identity = new URL(url)
    identity.hash = ""
    for (const key of [...identity.searchParams.keys()])
      if (/^(utm_|gclid|fbclid|srsltid)/i.test(key)) identity.searchParams.delete(key)
    if (seen.has(identity.href)) continue
    seen.add(identity.href)
    const thumb = item.thumbnail && webUrl(item.thumbnail)
    const rating = item.rating && item.rating > 0 && item.rating <= 5 ? item.rating : undefined
    const reviews =
      item.reviews != null && Number.isSafeInteger(item.reviews) && item.reviews >= 0
        ? item.reviews
        : undefined
    offers.push({
      title: item.title,
      store: item.source,
      link: url.href,
      price,
      amount,
      currency,
      thumbnail: thumb && /^encrypted-tbn\d*\.gstatic\.com$/.test(thumb.hostname) ? thumb.href : undefined,
      rating: reviews === 0 ? undefined : rating,
      reviews,
      inStock: item.in_stock,
    })
    if (offers.length === 36) break
  }
  return offers
}

export class SearchError extends Error {
  constructor(readonly status: number) {
    super("Product search unavailable")
  }
}

async function responseData(res: Response) {
  if (!res.ok) throw new SearchError(res.status === 429 ? 429 : 502)
  const data = (await res.json()) as Record<string, unknown>
  if (!data || typeof data !== "object") throw new SearchError(502)
  return data
}

// The provider accepts a private multipart upload and issues a short-lived image ID.
// Neither the key nor a public URL to the uploaded file is sent to the browser.
export async function findOffers(
  file: Blob,
  market: Market,
  hint: string,
  key: string,
  request: typeof fetch = fetch,
) {
  const signal = AbortSignal.timeout(28000)
  const form = new FormData()
  form.set("image", file, "product.jpg")
  form.set("api_key", key)
  const upload = await responseData(
    await request("https://serpapi.com/image", { method: "POST", body: form, redirect: "error", signal }),
  )
  if (typeof upload.image_id !== "string" || !upload.image_id) throw new SearchError(502)
  const query = new URLSearchParams({
    engine: "google_lens",
    image_id: upload.image_id,
    type: "visual_matches",
    country: market,
    hl: market === "il" ? "he" : "en",
    safe: "active",
    api_key: key,
  })
  if (hint) query.set("q", hint)
  const data = await responseData(
    await request("https://serpapi.com/search.json?" + query, { redirect: "error", signal }),
  )
  if (!Array.isArray(data.visual_matches)) {
    if (
      typeof data.error === "string" &&
      /hasn.t returned any results|did not match|no results found/i.test(data.error)
    )
      return []
    if (data.error || (data.search_metadata as { status?: string })?.status !== "Success")
      throw new SearchError(502)
    return []
  }
  return offersFromMatches(data.visual_matches)
}
