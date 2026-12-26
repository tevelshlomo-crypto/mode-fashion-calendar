import type { Metadata } from "next"
import "./globals.css"
export const metadata: Metadata = {
  title: "MODE — לוח האופנה",
  description: "לוח אירועי האופנה העולמי בעברית. שבועות אופנה, תצוגות, מגזינים, תערוכות ואירועים מיוחדים.",
  icons: { icon: "/favicon.svg" },
}
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl">
      <body>{children}</body>
    </html>
  )
}
