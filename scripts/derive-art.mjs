// Lighter copies of finished art. Run last, after prepare-art.mjs and bake-gate.mjs:   node scripts/derive-art.mjs
//   public/gate/*@2x.webp   the closed card for 2× screens (iPhone 11, XR, SE, iPads): less to move, so it opens smoothly
//   public/legacy/**.png    for iPhones and iPads too old for WebP (iOS 13 and earlier)
import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
const PUB = path.resolve(import.meta.dirname, '../public')
let total = 0

// The left flap with the seal already on it, as one picture (232 of the card's 340 units wide: the seal overhangs the flap).
{
  const k = 3
  const seal = await sharp(path.join(PUB, 'art/seal.webp')).resize(116 * k, Math.round(153.2 * k), { fit: 'fill' }).png().toBuffer()
  const flap = await sharp(path.join(PUB, 'gate/garden-l.webp')).png().toBuffer()
  const { height } = await sharp(flap).metadata()
  await sharp({ create: { width: 232 * k, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: flap, left: 0, top: 0 }, { input: seal, left: 112 * k, top: Math.round(height / 2 - 76.6 * k) }])
    .webp({ quality: 88, alphaQuality: 95, effort: 6 })
    .toFile(path.join(PUB, 'gate/sealed-l.webp'))
}
for (const dir of ['art', 'gate']) {
  await fs.mkdir(path.join(PUB, 'legacy', dir), { recursive: true })
  for (const f of (await fs.readdir(path.join(PUB, dir))).filter((f) => f.endsWith('.webp') && !f.includes('@2x'))) {
    const src = path.join(PUB, dir, f)
    const { width } = await sharp(src).metadata()
    if (dir === 'gate') await sharp(src).resize({ width: Math.round((width * 2) / 3) }).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(src.replace('.webp', '@2x.webp'))
    const o = await sharp(src).resize({ width: dir === 'gate' ? Math.round((width * 2) / 3) : Math.min(width, 800) }).png({ palette: true, quality: 82, effort: 8 }).toFile(path.join(PUB, 'legacy', dir, f.replace('.webp', '.png')))
    total += o.size
  }
}
console.log('legacy PNGs', `${(total / 1e6).toFixed(1)} MB`)
