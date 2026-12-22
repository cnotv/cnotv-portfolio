/**
 * Bakes `public/hero/garden-reflection.webp`, what the chrome logo mirrors: the hero photo wrapped
 * around it, muted and softened, with a brighter sky and a darker ground. The photo is followed by
 * its mirror image, so it closes without a seam.
 *
 * Run it again when the photo changes: `node scripts/bake-reflection.mjs`
 */
import { Buffer } from 'node:buffer'
import sharp from 'sharp'

/** How blurred the reflection is, in pixels of a photo that spans half the way around. */
const SOFTNESS = 10

const range = (length) => Array.from({ length }, (_, index) => index)
const clamp = (value) => Math.min(1, Math.max(0, value))
const smooth = (from, to, value) => {
  const share = clamp((value - from) / (to - from))
  return share * share * (3 - 2 * share)
}

const bakeReflection = async () => {
  const [width, height] = [1024, 512]
  const { data, info } = await sharp('public/hero/garden-2000.webp')
    .resize(width / 2, 288, { fit: 'fill' })
    .removeAlpha()
    .blur(SOFTNESS)
    .raw()
    .toBuffer({ resolveWithObject: true })
  const mirrored = (share, size) => {
    const phase = Math.abs(share) % 2
    return Math.min(size - 1, Math.floor((phase > 1 ? 2 - phase : phase) * size))
  }
  const pixels = Buffer.alloc(width * height * 3)
  range(width * height).forEach((pixel) => {
    const across = ((pixel % width) + 0.5) / width
    const latitude = (0.5 - (Math.floor(pixel / width) + 0.5) / height) * Math.PI
    const column = mirrored(across * 2, info.width)
    const row = mirrored(0.4 - latitude / (Math.PI * 0.62), info.height)
    const colour = [0, 1, 2].map((channel) => data[(row * info.width + column) * 3 + channel] / 255)
    const grey = 0.3 * colour[0] + 0.59 * colour[1] + 0.11 * colour[2]
    const sky = smooth(0.62, 0.9, Math.sin(latitude)) * 0.55
    const ground = 1 - smooth(0.25, 1, -Math.sin(latitude)) * 0.55
    pixels.set(
      colour.map((value) => {
        const muted = grey + (value - grey) * 0.32
        return Math.round(clamp((smooth(0, 1, muted) * 0.75 + muted * 0.35) * ground + sky) * 255)
      }),
      pixel * 3
    )
  })
  await sharp(pixels, { raw: { width, height, channels: 3 } })
    .webp({ quality: 85 })
    .toFile('public/hero/garden-reflection.webp')
}

await bakeReflection()
