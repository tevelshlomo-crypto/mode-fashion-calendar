import { headers } from "next/headers"
import { events, savedFor } from "./data"
import { nowInIsrael } from "./model"
import Calendar from "./calendar"
export const dynamic = "force-dynamic"
export default async function Page() {
  const account = (await headers()).get("oai-authenticated-user-id")
  const [feed, saved] = await Promise.all([events(), account ? savedFor(account) : Promise.resolve([])])
  return (
    <Calendar
      initial={feed.events}
      schedules={feed.weeks}
      date={nowInIsrael()}
      saved={saved}
      synced={!!account}
      updated={feed.updated}
    />
  )
}
