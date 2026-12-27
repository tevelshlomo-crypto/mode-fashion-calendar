"use client"
import { CalendarDays, Newspaper, ShoppingBag } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

const pages = [
  ["/", "לוח השנה", CalendarDays],
  ["/news", "חדשות אופנה", Newspaper],
  ["/shopping", "שופינג", ShoppingBag],
] as const

export function SiteHeader({
  page,
  children,
  reset,
}: {
  page: (typeof pages)[number][0]
  children?: ReactNode
  reset?: () => void
}) {
  const logo = (
    <>
      MODE
      <i />
    </>
  )
  return (
    <header className="wrap masthead">
      {reset ? (
        <button className="logo" aria-label="MODE עמוד הבית" dir="ltr" onClick={reset}>
          {logo}
        </button>
      ) : (
        <Link prefetch={false} className="logo" aria-label="MODE עמוד הבית" dir="ltr" href="/">
          {logo}
        </Link>
      )}
      <nav className="siteTabs" aria-label="מדורי האתר">
        {pages.map(([url, label, Icon]) => (
          <a
            key={url}
            href={url}
            aria-current={page === url ? "page" : undefined}
            onClick={
              reset && url === "/"
                ? (ev) => {
                    if (!ev.metaKey && !ev.ctrlKey && !ev.shiftKey && !ev.altKey) {
                      ev.preventDefault()
                      reset()
                    }
                  }
                : undefined
            }
          >
            <Icon size={18} />
            {label}
          </a>
        ))}
      </nav>
      {children}
    </header>
  )
}
