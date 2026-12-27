"use client"
import { useCallback, useEffect, useRef, useState } from "react"
import { ScanSearch, ImagePlus, LoaderCircle, Trash2, RefreshCw, LockKeyhole } from "lucide-react"

import Results, { type ResultSet } from "./results"
import { markets, maxUpload, type Market } from "./offers"

// Re-encode the pixels locally so the original filename, EXIF location and other metadata stay on-device.
async function prepare(file: File) {
  if (!/^image\/(jpeg|png|webp|heic|heif|avif)$/i.test(file.type))
    throw Error("יש לבחור תמונה בפורמט JPG, PNG או WebP.")
  if (file.size > 20 * 1024 * 1024) throw Error("התמונה גדולה מדי. בחרו קובץ עד 20 מגה־בייט.")
  const original = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = original
    await img.decode()
    const canvas = document.createElement("canvas")
    for (const [side, quality] of [
      [1440, 0.91],
      [1160, 0.84],
      [920, 0.78],
      [720, 0.68],
      [512, 0.62],
    ]) {
      const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight))
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
      const ctx = canvas.getContext("2d")!
      ctx.fillStyle = "#fff"
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality))
      if (jpeg && jpeg.size <= maxUpload) return jpeg
    }
    throw Error()
  } catch {
    throw Error("לא ניתן לקרוא את התמונה. נסו קובץ JPG או צילום מסך של הפריט.")
  } finally {
    URL.revokeObjectURL(original)
  }
}

export default function ImageSearch({ connected }: { connected: boolean }) {
  const picker = useRef<HTMLInputElement>(null)
  const product = useRef<Blob | null>(null)
  const active = useRef<AbortController | null>(null)
  const output = useRef<HTMLElement>(null)
  const [market, setMarket] = useState<Market>("il")
  const [hint, setHint] = useState("")
  const [lens, setLens] = useState(connected)
  const [searching, setSearching] = useState(false)
  const [results, setResults] = useState<ResultSet | null>(null)
  const version = useRef(0)
  const [preview, setPreview] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [over, setOver] = useState(false)

  const resetResults = useCallback(() => {
    active.current?.abort()
    active.current = null
    setResults(null)
    setSearching(false)
    setError("")
  }, [])
  const clear = useCallback(() => {
    version.current++
    resetResults()
    product.current = null
    setPreview("")
    setLoading(false)
  }, [resetResults])

  const choose = useCallback(
    async (file?: File) => {
      clear()
      if (!file) {
        setError("יש לבחור תמונה מהמכשיר.")
        return
      }
      const key = version.current
      setLoading(true)
      try {
        const jpeg = await prepare(file)
        if (key !== version.current || !picker.current) return
        product.current = jpeg
        setPreview(URL.createObjectURL(jpeg))
      } catch (err) {
        if (key === version.current) setError(err instanceof Error ? err.message : "בחרו תמונה אחרת.")
      } finally {
        if (key === version.current) setLoading(false)
      }
    },
    [clear],
  )
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )
  useEffect(() => {
    function paste(e: ClipboardEvent) {
      const file = e.clipboardData?.files[0]
      if (file?.type.startsWith("image/")) {
        e.preventDefault()
        void choose(file)
      }
    }
    document.addEventListener("paste", paste)
    return () => {
      document.removeEventListener("paste", paste)
      active.current?.abort()
    }
  }, [choose])

  async function search() {
    if (!product.current || !preview || loading || active.current) return
    resetResults()
    const request = new AbortController()
    active.current = request
    setSearching(true)
    try {
      let matches: ResultSet
      if (lens) {
        const res = await fetch("/api/shopping", {
          method: "POST",
          body: product.current,
          signal: request.signal,
          headers: {
            "Content-Type": "image/jpeg",
            "X-Market": market,
            "X-Product": encodeURIComponent(hint.trim()),
          },
        })
        if (request.signal.aborted) return
        const payload = (await res.json()) as { offers?: ResultSet["offers"]; error?: string }
        if (request.signal.aborted) return
        if (!res.ok || !Array.isArray(payload.offers)) {
          const messages: Record<string, string> = {
            limit: "בוצעו כמה חיפושים ברצף. אפשר לנסות שוב בעוד דקה.",
            image: "לא ניתן לקרוא את הקובץ. נסו תמונה אחרת.",
            quota: "מכסת החיפוש של Google Lens אינה זמינה כרגע. אפשר לעבור לחיפוש בקטלוג.",
            unavailable: "חיפוש Google Lens אינו מחובר כרגע. אפשר לעבור לחיפוש בקטלוג.",
          }
          setError(
            messages[payload.error || ""] || "שירות החיפוש לא החזיר תשובה. נסו שוב או בחרו בחיפוש בקטלוג.",
          )
          return
        }
        matches = { offers: payload.offers, market }
      } else {
        const { catalogMatch } = await import("./catalog")
        if (request.signal.aborted) return
        matches = await catalogMatch(preview)
      }
      if (!request.signal.aborted) {
        setResults(matches)
        requestAnimationFrame(() => output.current?.scrollIntoView({ block: "start" }))
      }
    } catch {
      if (!request.signal.aborted) setError("החיפוש לא הושלם. בדקו את החיבור ונסו שוב.")
    } finally {
      if (active.current === request) {
        active.current = null
        setSearching(false)
      }
    }
  }

  return (
    <>
      <div className="shoppingLayout">
        <div>
          <input
            type="file"
            hidden
            ref={picker}
            aria-label="בחירת תמונת פריט"
            accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif"
            onChange={(e) => {
              const file = e.currentTarget.files?.[0]
              e.currentTarget.value = ""
              if (file) void choose(file)
            }}
          />
          <form
            className="shopForm"
            onSubmit={(ev) => {
              ev.preventDefault()
              void search()
            }}
          >
            <button
              type="button"
              className={"dropZone" + (over ? " over" : "") + (preview ? " ready" : "")}
              onClick={() => picker.current?.click()}
              aria-label={preview ? "החלפת תמונה" : "בחירת תמונה"}
              aria-busy={loading}
              onDragOver={(e) => {
                e.preventDefault()
                setOver(true)
              }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => {
                e.preventDefault()
                setOver(false)
                void choose(e.dataTransfer.files[0])
              }}
            >
              {preview ? (
                <>
                  {/* This local blob URL must never be passed to an image optimization server. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preview} alt="תצוגה מקדימה של הפריט" />
                  <span className="replace">
                    <RefreshCw size={16} />
                    החלפת תמונה
                  </span>
                </>
              ) : (
                <>
                  <ImagePlus size={42} />
                  <strong>{loading ? "מכינים את התמונה…" : "בחירת תמונה"}</strong>
                  <span>אפשר גם לגרור לכאן תמונה או להדביק צילום מסך</span>
                  <small>
                    <bdi dir="ltr">JPG · PNG · WebP</bdi> עד 20 מגה־בייט
                  </small>
                </>
              )}
            </button>
            {connected && (
              <div className="providerChoice" role="group" aria-label="מקור החיפוש">
                <button
                  type="button"
                  aria-pressed={lens}
                  onClick={() => {
                    if (!lens) {
                      resetResults()
                      setLens(true)
                    }
                  }}
                >
                  Google Lens
                </button>
                <button
                  type="button"
                  aria-pressed={!lens}
                  onClick={() => {
                    if (lens) {
                      resetResults()
                      setLens(false)
                    }
                  }}
                >
                  קטלוג במכשיר
                </button>
              </div>
            )}
            {lens && (
              <div className="marketRow">
                <label>
                  אזור חיפוש
                  <select
                    value={market}
                    onChange={(ev) => {
                      resetResults()
                      setMarket(ev.target.value as Market)
                    }}
                  >
                    {Object.entries(markets).map(([key, label]) => (
                      <option value={key} key={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  מותג או דגם (לא חובה)
                  <input
                    type="text"
                    dir="auto"
                    placeholder="למשל Adidas Samba"
                    maxLength={90}
                    value={hint}
                    onChange={(ev) => {
                      resetResults()
                      setHint(ev.target.value)
                    }}
                  />
                </label>
              </div>
            )}
            {error && (
              <p className="uploadError" role="alert">
                {error}
              </p>
            )}
            <div className="shopButtons">
              <button disabled={!preview || loading || searching} type="submit">
                {searching ? <LoaderCircle className="spin" size={20} /> : <ScanSearch size={21} />}
                <span aria-live="polite">
                  {searching ? "מחפשים התאמות…" : lens ? "חיפוש חנויות ומחירים" : "חיפוש בקטלוג"}
                </span>
              </button>
              {preview && (
                <button type="button" onClick={clear} title="הסרת התמונה" aria-label="הסרת התמונה">
                  <Trash2 size={21} />
                </button>
              )}
            </div>
            <p className="privacy">
              <LockKeyhole size={16} />
              <span>
                {lens
                  ? "בלחיצה על חיפוש, עותק ללא שם הקובץ ונתוני מיקום יועבר דרך שרת MODE ל־SerpApi ול־Google Lens, לצד אזור החיפוש והטקסט שהזנתם. MODE לא שומר את התמונה."
                  : "בחיפוש בקטלוג, ההשוואה מתבצעת במכשיר בלבד. תמונת החיפוש אינה נשלחת לשרת."}
              </span>
            </p>
          </form>
        </div>
        <section className="shopTips">
          <h2>{lens ? "איך מוצאים את הפריט?" : "חיפוש בקטלוג"}</h2>
          <ol>
            <li>
              בחרו תמונה ברורה של הבגד או האביזר. אם יש בה כמה פריטים, כדאי לחתוך אותה סביב הפריט המבוקש.
            </li>
            <li>
              {lens
                ? "בחרו את אזור החיפוש. אם ידוע לכם שם המותג או הדגם, הוסיפו אותו כדי לצמצם את התוצאות."
                : "ההשוואה מוגבלת למבחר פריטים מהחנויות האמריקאיות של Nike, Gymshark ו־Zappos. המחירים בדולרים. החיפוש הזה לא משתמש ב־Google Lens."}
            </li>
            <li>
              כאן בעמוד יופיעו התאמות לפי מראה עם חנות ומחיר. כשיש נתוני ביקורות, יוצגו גם הדירוג או מספר
              הביקורות. לחיצה על פריט תפתח את עמוד המוצר בחנות.
            </li>
          </ol>
        </section>
      </div>
      {results && (
        <section ref={output} className="matchResults" aria-label="תוצאות חיפוש מוצרים" aria-live="polite">
          <Results results={results} />
        </section>
      )}
    </>
  )
}
