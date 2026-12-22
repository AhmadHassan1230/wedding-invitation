// The closed card as finished pictures, so every phone shows exactly the same thing and opens it smoothly.
// Needs the dev server:   node scripts/bake-gate.mjs [http://localhost:5464]
import { execFileSync } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { outline, toPath } from '../src/geometry.ts'

const ROOT = path.resolve(import.meta.dirname, '..')
const OUT = path.join(ROOT, 'public/gate')
const url = process.argv[2] ?? 'http://localhost:5464'
await fs.mkdir(OUT, { recursive: true })
const [w, h, k] = [340, 673, 3]
const shot = (which) => {
  execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--user-data-dir=/tmp/dw-cards-profile', '--disable-gpu', '--hide-scrollbars', `--force-device-scale-factor=${k}`, `--window-size=${w},${h}`, '--virtual-time-budget=15000', `--screenshot=/tmp/dw-${which}.png`, `${url}/?card=${which}`], { stdio: 'ignore' })
  return sharp(`/tmp/dw-${which}.png`).resize(w * k, h * k).removeAlpha().toBuffer()
}
const base = await shot('gate')
const liner = await shot('liner')
const garden = await sharp(path.join(ROOT, 'public/art/outside.webp')).resize(Math.round(w * k * 0.756), Math.round(h * k * 0.87), { fit: 'fill' }).toBuffer()
const full = await sharp(base).composite([{ input: garden, left: Math.round(w * k * 0.122), top: Math.round(h * k * 0.066), blend: 'multiply' }]).png().toBuffer()

const arch = toPath(outline('arch', w, h, 0, 1))
/** Left flap ends in a soft wave; the right one tucks under it. */
const wave = (s) => {
  let d = `M${s === 'l' ? 0 : w} 0`
  for (let i = 0; i <= 240; i++) d += `L${(s === 'l' ? w / 2 + 5 + 5 * Math.cos((i / 240) * Math.PI * 12) : w / 2 - 4).toFixed(2)} ${((i / 240) * h).toFixed(2)}`
  return `${d}L${s === 'l' ? 0 : w} ${h}Z`
}
const box = { l: { left: 0, width: 180 * k }, r: { left: 166 * k, width: 174 * k } }
for (const s of ['l', 'r']) {
  const mask = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * k}" height="${h * k}" viewBox="0 0 ${w} ${h}"><clipPath id="a"><path d="${arch}"/></clipPath><path d="${wave(s)}" clip-path="url(#a)"/></svg>`)).png().toBuffer()
  // a hairline of shade along the free edge, so the left flap reads as lying on top
  const edge = s === 'r' ? await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * k}" height="${h * k}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g"><stop offset="0" stop-color="#5a3a30" stop-opacity=".3"/><stop offset="1" stop-color="#5a3a30" stop-opacity="0"/></linearGradient></defs><path d="M160 0H${w / 2 + 17}V${h}H160Z" fill="url(#g)"/></svg>`)).png().toBuffer() : null
  const cut = async (art, name, q) => {
    const lay = [...(edge && name !== 'liner' ? [{ input: edge }] : []), { input: mask, blend: 'dest-in' }]
    const b = await sharp(art).ensureAlpha().composite(lay).png().toBuffer()
    const i = await sharp(b).extract({ ...box[s], top: 0, height: h * k }).webp({ quality: q, alphaQuality: 90, effort: 6 }).toFile(path.join(OUT, `${name}-${s}.webp`))
    console.log(`${name}-${s}`, i.width, i.height, `${(i.size / 1024) | 0} KB`)
  }
  await cut(base, 'paper', 78)
  await cut(full, 'garden', 82)
  await cut(liner, 'liner', 74)
  await cut(await sharp({ create: { width: w * k, height: h * k, channels: 3, background: '#54382e' } }).png().toBuffer(), 'shade', 20)
}
