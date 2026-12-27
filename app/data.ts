import { getDb } from "@/db"
import { changes, bookmarks } from "@/db/schema"
import { eq } from "drizzle-orm"
import { seed } from "./edition"
import { eligible, byTime, type EventItem } from "./model"

export async function events() {
  const result = new Map<string, EventItem>(seed.map((e) => [e.id, e]))
  let updated = "2026-12-27T19:30:00.000Z"
  const editionDate = updated
  for (const edit of await getDb().select().from(changes).all()) {
    if (edit.payload && result.has(edit.id) && edit.updated < editionDate) continue
    if (edit.payload) {
      const record = JSON.parse(edit.payload)
      const original = result.get(edit.id)
      // Older records only had an illustration key. Retain exact images when those edits are read.
      if (record.image) {
        record.photo ??= original?.photo
        record.language ??= original?.language
        delete record.image
      }
      result.set(edit.id, record)
    } else result.delete(edit.id)
    if (edit.updated > updated) updated = edit.updated
  }
  const all = [...result.values()].filter(eligible).sort(byTime)
  return {
    events: all.filter((e) => e.kind !== "week"),
    weeks: all.filter((e) => e.kind === "week"),
    updated,
  }
}

export async function savedFor(account: string): Promise<string[]> {
  const row = await getDb().select().from(bookmarks).where(eq(bookmarks.account, account)).get()
  return row ? JSON.parse(row.items) : []
}
