"use client"
import { useCallback, useEffect, useRef, useState } from "react"
import { ScanSearch, ImagePlus, ArrowUpLeft, Trash2, RefreshCw, LockKeyhole } from "lucide-react"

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
    const scale = Math.min(1, 1920 / Math.max(img.naturalWidth, img.naturalHeight))
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
    const ctx = canvas.getContext("2d")!
    ctx.fillStyle = "#fff"
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.93))
    if (!jpeg) throw Error()
    return new File([jpeg], "product.jpg", { type: "image/jpeg" })
  } catch {
    throw Error("לא ניתן לקרוא את התמונה. נסו קובץ JPG או צילום מסך של הפריט.")
  } finally {
    URL.revokeObjectURL(original)
  }
}

export default function ImageSearch() {
  const picker = useRef<HTMLInputElement>(null)
  const upload = useRef<HTMLInputElement>(null)
  const version = useRef(0)
  const [preview, setPreview] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [over, setOver] = useState(false)

  const clear = useCallback(() => {
    version.current++
    if (upload.current) upload.current.value = ""
    setPreview("")
    setLoading(false)
    setError("")
  }, [])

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
        const product = await prepare(file)
        if (key !== version.current || !upload.current) return
        const transfer = new DataTransfer()
        transfer.items.add(product)
        upload.current.files = transfer.files
        setPreview(URL.createObjectURL(product))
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
    }
  }, [choose])

  return (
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
          action="https://lens.google.com/upload?hl=he"
          method="post"
          encType="multipart/form-data"
          target="_blank"
          rel="noopener noreferrer"
          onSubmit={(ev) => {
            if (!preview || !upload.current?.files?.length) {
              ev.preventDefault()
              setError("בחרו תמונה כדי להתחיל בחיפוש.")
            }
          }}
        >
          <input ref={upload} type="file" name="encoded_image" hidden />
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
          {error && (
            <p className="uploadError" role="alert">
              {error}
            </p>
          )}
          <div className="shopButtons">
            <button disabled={!preview || loading} type="submit">
              <ScanSearch size={21} />
              חיפוש מוצרים ב־Google Lens
              <ArrowUpLeft size={19} />
            </button>
            {preview && (
              <button type="button" onClick={clear} title="הסרת התמונה" aria-label="הסרת התמונה">
                <Trash2 size={21} />
              </button>
            )}
          </div>
          <p className="privacy">
            <LockKeyhole size={16} />
            התמונה נשארת במכשיר עד הלחיצה על חיפוש. אז נשלח עותק ישירות לגוגל, בלי שם הקובץ המקורי ונתוני
            המיקום. MODE לא שומר תמונות.
          </p>
        </form>
      </div>
      <section className="shopTips">
        <h2>איך מוצאים את הפריט?</h2>
        <ol>
          <li>בחרו תמונה ברורה של הבגד או האביזר. אם יש בה כמה פריטים, כדאי לחתוך אותה סביב הפריט המבוקש.</li>
          <li>
            לחצו על חיפוש. התוצאות ייפתחו בלשונית חדשה של Google Lens, ושם אפשר למקד את המסגרת על הפריט.
          </li>
          <li>
            חפשו קישורים לחנויות או בחרו במסנן ״מוצרים״ אם הוא מופיע. ייתכן שיוצגו גם דגמים דומים. בדקו באתר
            החנות את הדגם, המחיר והמשלוח.
          </li>
        </ol>
        <a href="https://www.google.com/imghp?hl=he" target="_blank" rel="noopener noreferrer">
          אם החיפוש לא נפתח, אפשר להעלות ישירות בגוגל <ArrowUpLeft size={16} />
        </a>
      </section>
    </div>
  )
}
