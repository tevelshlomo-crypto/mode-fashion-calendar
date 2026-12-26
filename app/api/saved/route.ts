import { getDb } from "@/db"
import { bookmarks } from "@/db/schema"
import { z } from "zod/v4"
export async function POST(req: Request) {
  const account = req.headers.get("oai-authenticated-user-id")
  if (!account || !req.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 403 })
  const parsed = z
    .array(z.string().regex(/^[a-z0-9-]{1,100}$/))
    .max(2000)
    .safeParse(await req.json().catch(() => null))
  if (!parsed.success) return new Response(null, { status: 400 })
  const items = JSON.stringify([...new Set(parsed.data)])
  await getDb()
    .insert(bookmarks)
    .values({ account, items })
    .onConflictDoUpdate({ target: bookmarks.account, set: { items } })
  return Response.json({ ok: true })
}
