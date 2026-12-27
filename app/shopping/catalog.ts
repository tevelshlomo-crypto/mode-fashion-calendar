import { loadGraphModel } from "@tensorflow/tfjs-converter"
import { vector } from "./features"
import type { Offer } from "./offers"

async function resource(path: string) {
  const response = await fetch("/match/" + path)
  if (!response.ok) throw Error("catalog")
  return response
}

const load = () =>
  Promise.all([
    loadGraphModel("/match/model.json"),
    resource("vectors.bin")
      .then((r) => r.arrayBuffer())
      .then((b) => new Uint8Array(b)),
    resource("catalog.json").then((r) => r.json() as Promise<{ date: string; products: Offer[] }>),
  ])
let resources: ReturnType<typeof load> | undefined

async function extract(url: string) {
  const image = new Image()
  image.src = url
  await image.decode()
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 224
  const ctx = canvas.getContext("2d")!
  ctx.drawImage(image, 0, 0, 224, 224)
  const rgba = ctx.getImageData(0, 0, 224, 224).data
  const pixels = new Uint8Array(224 * 224 * 3)
  for (let i = 0, j = 0; i < rgba.length; i += 4) {
    pixels[j++] = rgba[i]
    pixels[j++] = rgba[i + 1]
    pixels[j++] = rgba[i + 2]
  }
  return pixels
}

export async function catalogMatch(url: string) {
  const [[model, matrix, catalog], pixels] = await Promise.all([
    (resources ??= load().catch((err) => {
      resources = undefined
      throw err
    })),
    extract(url),
  ])
  const needle = vector(model, pixels)
  if (matrix.length !== needle.length * catalog.products.length) throw Error("catalog")
  const norm = Math.hypot(...needle) || 1
  const scored = catalog.products
    .map((offer, i) => {
      const start = i * needle.length
      let size = 0,
        dot = 0
      for (let j = 0; j < needle.length; j++) {
        const value = matrix[start + j]
        dot += needle[j] * value
        size += value * value
      }
      return { offer, score: dot / (Math.sqrt(size) * norm || 1) }
    })
    .sort((a, b) => b.score - a.score)
  const minimum = Math.max(0.43, Math.min(0.76, (scored[0]?.score || 0) - 0.14))
  const offers = scored
    .filter((item) => item.score >= minimum)
    .slice(0, 12)
    .map((item) => item.offer)
  return { offers, date: catalog.date, size: catalog.products.length }
}
