import * as tf from "@tensorflow/tfjs-core"
import { type GraphModel } from "@tensorflow/tfjs-converter"
import "@tensorflow/tfjs-backend-cpu"

// Augment MobileNet's general features with a small central color histogram.
export function vector(model: GraphModel, rgb: Uint8Array) {
  const values = tf.tidy(() => {
    const pixels = tf.tensor4d(rgb, [1, 224, 224, 3], "float32")
    return (model.predict(tf.div(pixels, 255)) as tf.Tensor).dataSync()
  })
  const histogram = new Float32Array(64)
  for (let y = 32; y < 192; y += 3)
    for (let x = 32; x < 192; x += 3) {
      const i = (y * 224 + x) * 3
      histogram[(rgb[i] >> 6) * 16 + (rgb[i + 1] >> 6) * 4 + (rgb[i + 2] >> 6)]++
    }
  const color = histogram.map(Math.sqrt)
  const features = Math.hypot(...values) || 1
  const norm = Math.hypot(...color) || 1
  return Uint8Array.from(
    [...Array.from(values, (n) => (n / features) * 255), ...Array.from(color, (n) => (n / norm) * 110)],
    (n) => Math.min(255, Math.round(Math.max(n, 0))),
  )
}
