import type { EventItem } from "./model"
import records from "./events.json"

// The photo manifest is part of the initial edition. Subsequent updates live in D1.
export const seed = records as EventItem[]
