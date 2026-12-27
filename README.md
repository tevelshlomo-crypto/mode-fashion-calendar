# MODE — לוח האופנה

[פתיחת הלוח הציבורי](https://mode-fashion-calendar.vastoak2048.chatgpt.site)

לוח אופנה בעברית עם תצוגות לפי מותג, תערוכות, שערי מגזינים באנגלית ובספרדית ואירועים מיוחדים. הלוח מציג שעה מקומית ושעון ישראל, מאפשר שמירה אישית, חיפוש, קישורים ישירים והוספה ליומן.

[חדשות אופנה](https://mode-fashion-calendar.vastoak2048.chatgpt.site/news) מרכזת קישורים למקורות מקצועיים עם סינון לפי נושא. [שופינג](https://mode-fashion-calendar.vastoak2048.chatgpt.site/shopping) מאפשר לחפש פריט על סמך תמונה בעזרת Google Lens. במצב Google Lens, בלחיצה על חיפוש הדפדפן יוצר עותק בלי המטא־נתונים של הקובץ. שרת האתר מעביר אותו ל־SerpApi כדי לקבל מגוגל הצעות עם מחיר, קישור לחנות ודירוג כשיש. החיפוש בקטלוג המצומצם מתבצע במכשיר.

## Local development

Use Node.js 22.13 or newer and npm. In a fresh checkout run the following from the repository root.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_breezy_miss_america.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_dark_iron_lad.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0002_bitter_xorn.sql
npm run dev
```

Run each migration only once. For subsequent sessions use `npm run dev`. Check the feed, time conversions, images, weekly groups, language rules and calendar downloads with `node scripts/check-calendar.mjs`. Run `npx tsc --noEmit` for type checks.

## Data and hosting

The live deployment runs on ChatGPT Sites with a D1 database. The source snapshot in this repository includes the starting edition and credited images. The hosted daily task writes verified changes to the live database. Anonymous visitors save events in their browser. The repository contains no deployment credentials, reader data or live database export.

- `app/events.json` contains the dated edition and image provenance. Image rights belong to the credited photographers, publications and organizers.
- `app/data.ts` merges the edition with later updates and separates the week index from individual cards.
- `app/api/events/route.ts` validates updates and requires a short-lived editor key for changes. Reading the key requires separate access to the Sites management tools.
- `public/updates.txt` documents the daily research and verification process.
- The deployment uses server functions and persistent storage. GitHub stores the code separately from the public site.


## Visual shopping

Use the server-only Sites secret `SERPAPI_KEY` for Google Lens. A developer can set it in the ignored local `.dev.vars` for development. Never add the value to the repository. Set runtime secrets before deployment. Without the secret only the device catalog is offered.

The browser removes EXIF data and compresses the image to fit the provider's 500 KB limit. The shopping endpoint accepts a JPEG, a region, and an optional product hint. It exchanges the upload for a short-lived image ID and requests Google Lens visual matches. It never stores the submitted photo in D1. Anonymous per-minute counters help limit use of the shared provider quota. Only results with direct HTTPS links and positive prices in a specified currency are displayed. Ratings and review counts belong to each separate listing. Run `node scripts/check-shopping.mjs` to test parsing and data quality without consuming a search.

The optional device search uses MobileNet features and color similarity against a dated set of product listings from Nike US, Gymshark US and Zappos. Prices in this catalog are historical snapshots. The catalog, feature vectors and date must be updated together. The model license and attribution are in `public/match/`. Retailer thumbnails are loaded from the original sites.
