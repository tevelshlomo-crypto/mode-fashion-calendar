import { build } from "esbuild"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const bundle = await build({
  entryPoints: ["app/api/shopping/lens.ts"],
  bundle: true,
  format: "esm",
  platform: "node",
  write: false,
})
const { offersFromMatches, findOffers } = await import(
  "data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].contents).toString("base64")
)
const item = {
  title: "Example product",
  source: "Merchant",
  link: "https://store.example/product",
  price: { value: "$99*", currency: "$", extracted_value: 99 },
  rating: 4.7,
  reviews: 20,
}
const other = {
  ...item,
  link: "https://other.example/item",
  source: "Other",
  price: { value: "₪399", extracted_value: 399, currency: "₪" },
  rating: null,
  reviews: null,
}
const matches = [
  item,
  { ...item, link: item.link + "?utm_medium=test" },
  other,
  { ...item, link: "https://lens.google.com/search" },
  { ...item, link: "javascript:void(0)" },
  { ...other, link: "https://missing.example/price", price: undefined },
  { ...other, link: "https://gone.example/item", in_stock: false },
]
const output = offersFromMatches(matches)
assert.equal(output.length, 2)
assert.equal(output[0].price, "$99")
assert.equal(output[0].reviews, 20)
assert.equal(output[1].price, "₪399")
assert.equal(output[1].rating, undefined)
assert.equal(output[1].reviews, undefined)
let step = 0
const mock = async (url, params) => {
  if (!step++) {
    assert.equal(url, "https://serpapi.com/image")
    assert.equal(params.body.get("image").name, "product.jpg")
    return Response.json({ image_id: "fixture-image" })
  }
  const q = new URL(url).searchParams
  for (const [k, v] of Object.entries({
    image_id: "fixture-image",
    type: "visual_matches",
    country: "il",
    engine: "google_lens",
    q: "shoes",
  }))
    assert.equal(q.get(k), v)
  return Response.json({ visual_matches: matches })
}
const actual = await findOffers(new Blob(["fixture"]), "il", "shoes", "fixture-key", mock)
assert.equal(step, 2)
assert.deepEqual(output, actual)
assert(!JSON.stringify(output).includes("fixture-key"))
await assert.rejects(
  () => findOffers(new Blob(), "il", "", "", async () => new Response(null, { status: 429 })),
  (error) => error.status === 429,
)
const catalog = JSON.parse(readFileSync("public/match/catalog.json", "utf8"))
assert.equal(readFileSync("public/match/vectors.bin").length, catalog.products.length * 576)
for (const row of catalog.products) {
  assert(row.price && row.amount > 0 && row.store && row.currency)
  assert(row.link.startsWith("https://"))
  assert(!row.rating || (row.rating > 0 && row.rating <= 5))
}
console.log(
  "Lens request, pricing, reviews, missing data, errors and " +
    catalog.products.length +
    " local products checked.",
)
