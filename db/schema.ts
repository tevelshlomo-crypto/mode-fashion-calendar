import { sqliteTable, text } from "drizzle-orm/sqlite-core"

// The live feed overlays the bundled initial edition, including cancellation tombstones.
export const changes = sqliteTable("fashion_edits", {
  id: text("id").primaryKey(),
  payload: text("payload"),
  updated: text("updated").notNull(),
})
export const bookmarks = sqliteTable("fashion_bookmarks", {
  account: text("account").primaryKey(),
  items: text("items").notNull(),
})

// A short-lived challenge is readable only through the authenticated Sites database tools.
export const editorChallenge = sqliteTable("editor_challenge", {
  slot: text("slot").primaryKey(),
  value: text("value").notNull(),
  expires: text("expires").notNull(),
})
