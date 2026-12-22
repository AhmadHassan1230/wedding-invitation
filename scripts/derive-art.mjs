// Lighter copies of finished art. Run last, after prepare-art.mjs and bake-gate.mjs:   node scripts/derive-art.mjs
//   public/gate/*@2x.webp   the closed card for 2× screens (iPhone 11, XR, SE, iPads): less to move, so it opens smoothly
//   public/legacy/**.png    for iPhones and iPads too old for WebP (iOS 13 and earlier)
import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
const PUB = path.resolve(import.meta.dirname, '../public')
let total = 0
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
