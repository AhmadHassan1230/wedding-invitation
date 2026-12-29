// Source paintings (art-src/) → web-ready art (public/art/).   node scripts/prepare-art.mjs
import sharp from 'sharp'
import fs from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { runnerImport } from 'vite'

const ROOT = path.resolve(import.meta.dirname, '..')
const V4 = path.join(ROOT, 'art-src/v4')
const CANVA = path.join(ROOT, 'art-src/canva')
const AG = path.join(ROOT, 'art-src')
const OUT = path.join(ROOT, 'public/art')
await fs.rm(OUT, { recursive: true, force: true })
await fs.mkdir(OUT, { recursive: true })
const out = (n) => path.join(OUT, n)
const agFile = async (p) => path.join(AG, (await fs.readdir(AG)).find((f) => f.startsWith(p)))

const raw = async (input, width) => {
  let p = Buffer.isBuffer(input) || typeof input === 'string' ? sharp(input) : input
  if (width) p = p.resize({ width, withoutEnlargement: true })
  const { data, info } = await p.ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { data, w: info.width, h: info.height }
}
const toSharp = (i) => sharp(i.data, { raw: { width: i.w, height: i.h, channels: 4 } })
const write = async (p, name, opts = {}) => {
  const i = await p.webp({ quality: 84, alphaQuality: 90, effort: 5, ...opts }).toFile(out(name))
  console.log(name, `${i.width}×${i.height}`, `${(i.size / 1024) | 0} KB`)
}
const trimmed = (f) => sharp(f).trim({ threshold: 6 }).toBuffer()

/** Watercolour on white → transparent pigment. */
function pigment(img) {
  const { data } = img
  for (let p = 0; p < data.length; p += 4) {
    const s = (v) => (v >= 247 ? 255 : v >= 233 ? v + ((v - 233) / 14) * (255 - v) : v)
    const c = [s(data[p]), s(data[p + 1]), s(data[p + 2])]
    const lo = Math.min(...c), hi = Math.max(...c)
    let a = Math.min(1, ((255 - lo) / 255) * 1.5 + ((hi - lo) / 255) * 0.7)
    a = a < 0.03 ? 0 : a < 0.16 ? ((a - 0.03) / 0.13) * 0.16 : a
    const k = Math.max(a, 0.3)
    for (let j = 0; j < 3; j++) data[p + j] = Math.max(0, Math.min(255, 255 - (255 - c[j]) / k))
    data[p + 3] = a * 255
  }
  return img
}

/** Cut an object out of white by flooding in from the edges. */
function flood(img, thr = 243, seeds = [], grey = 0) {
  const { data, w, h } = img
  const bg = new Uint8Array(w * h)
  const q = []
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return
    const i = y * w + x
    const c = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]], lo = Math.min(...c)
    if (!bg[i] && (lo >= thr || Math.max(...c) - lo < grey)) (bg[i] = 1), q.push(i)
  }
  for (let x = 0; x < w; x++) push(x, 0), push(x, h - 1)
  for (let y = 0; y < h; y++) push(0, y), push(w - 1, y)
  for (const [x, y] of seeds) push(Math.round(x * w), Math.round(y * h))
  while (q.length) {
    const i = q.pop(), x = i % w, y = (i / w) | 0
    push(x - 1, y), push(x + 1, y), push(x, y - 1), push(x, y + 1)
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (bg[i]) { data[i * 4 + 3] = 0; continue }
      let n = 0
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) n += bg[Math.min(h - 1, Math.max(0, y + dy)) * w + Math.min(w - 1, Math.max(0, x + dx))]
      if (n) data[i * 4 + 3] = 255 * Math.max(0, 1 - n / 6)
    }
  return img
}

const chromeShot = async (body, size, file) => {
  await fs.writeFile('/tmp/dw-shot.html', `<meta charset=utf8><style>body{margin:0;background:#fff}</style>${body}`)
  execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--window-size=${size}`, '--virtual-time-budget=10000', `--screenshot=${file}`, 'file:///tmp/dw-shot.html'], { stdio: 'ignore' })
}
/** Dark ink on white → alpha mask, printed in any colour with CSS. */
const ink = async (input, width, gamma = 1) => {
  const g = await raw(input, width)
  for (let p = 0; p < g.data.length; p += 4) {
    const v = (255 - (g.data[p] * 0.3 + g.data[p + 1] * 0.59 + g.data[p + 2] * 0.11)) / 255
    g.data[p + 3] = 255 * Math.pow(Math.min(1, Math.max(0, v - 0.03) * 1.08), gamma)
    g.data.fill(0, p, p + 3)
  }
  return g
}

const V6 = path.join(ROOT, 'art-src/v6')

/** A soft painted shadow inside the picture itself, so phones never have to compute one. */
const grounded = async (p, blur = 3, dy = 4) => {
  const b = await p.png().toBuffer()
  const { width, height } = await sharp(b).metadata()
  const a = await sharp(b).extractChannel(3).linear(0.3, 0).blur(blur).toBuffer()
  const sh = await sharp({ create: { width, height, channels: 3, background: '#604830' } }).joinChannel(a).png().toBuffer()
  const low = await sharp({ create: { width, height: height + dy, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: sh, left: 0, top: dy }]).png().toBuffer()
  return sharp(await sharp(low).extract({ left: 0, top: 0, width, height }).composite([{ input: b }]).png().toBuffer())
}

/* ── The block-printed cloth, as one tile ── */
{
  const { jaalTile } = await import('../src/textile.ts')
  for (const [name, o] of [['cloth-rose', {}], ['cloth-sage', { ground: '#dfe3d3', line: '#a9b39b', head: '#cf9aa0', leaf: '#8e9b82', accent: '#e9eee0' }]]) {
    // the print's speckle is drawn per tile, so three by three keeps the middle one seamless
    await chromeShot(`<div style='width:648px;height:936px;background:${jaalTile(o).replaceAll("'", '%27')} 0 0/216px 312px'></div>`, '648,936', `/tmp/dw-${name}.png`)
    await write(sharp(await sharp(`/tmp/dw-${name}.png`).extract({ left: 216, top: 312, width: 216, height: 312 }).png().toBuffer()), `${name}.webp`, { quality: 88 })
  }
}

/* ── Outside of the gatefold, and the watercolour ground ── */
const V9 = path.join(ROOT, 'art-src/v9')
// The closed card is one whole painting on white, printed onto the paper with a multiply blend: nothing is cut out.
await write(sharp(await trimmed(path.join(V9, 'outside-soft.png'))).resize({ width: 1100 }).sharpen({ sigma: 1.1 }).linear(1.05, 0), 'outside.webp', { quality: 88 })
await write(sharp(await trimmed(path.join(V6, 'wash.png'))).resize({ width: 450 }).blur(5).resize({ width: 900 }), 'wash.webp', { quality: 80 })

const V8 = path.join(ROOT, 'art-src/v8')

/* ── The couple's monogram: their exact drawing, only sharpened ── */
{
  const big = await sharp(path.join(AG, 'monogram-client.jpg')).greyscale().resize({ width: 2940, kernel: 'cubic' }).blur(3).linear(3.2, -280).toBuffer()
  const m = await toSharp(await ink(await sharp(big).trim({ threshold: 30 }).toBuffer())).png().toBuffer()
  await write(sharp(m).resize({ width: 900 }), 'monogram.webp', { alphaQuality: 100 })

  // …pressed into real wax: a soft bevel lit from the upper left, plus a tight highlight on the ridge
  // the wax is trimmed to its own outline, and the mark sits on the centre of the beaded ring
  const cutWax = await sharp(await toSharp(flood(await raw(await trimmed(path.join(V8, 'seal.png')), 1400), 236, [], 27)).png().toBuffer()).trim({ threshold: 40 }).png().toBuffer()
  const seal = await raw(cutWax, 760)
  const S = { w: seal.w, h: seal.h }
  const ring = { x: 0.487, y: 0.489 }
  const mark = await sharp(await sharp(m).trim({ threshold: 40 }).toBuffer()).resize({ width: Math.round(S.w * 0.47) }).png().toBuffer()
  const mm = await sharp(mark).metadata()
  const height = async (blur) => {
    const h = await sharp({ create: { width: S.w, height: S.h, channels: 3, background: '#000' } })
      .composite([{ input: await sharp(mark).negate({ alpha: false }).toBuffer(), left: Math.round(S.w * ring.x - mm.width / 2), top: Math.round(S.h * ring.y - mm.height / 2) }])
      .blur(blur).greyscale().raw().toBuffer({ resolveWithObject: true })
    return (x, y) => h.data[(Math.min(S.h - 1, Math.max(0, y)) * S.w + Math.min(S.w - 1, Math.max(0, x))) * h.info.channels] / 255
  }
  const soft = await height(2.6), fine = await height(1)
  for (let y = 0; y < S.h; y++)
    for (let x = 0; x < S.w; x++) {
      const p = (y * S.w + x) * 4
      const slope = soft(x + 2, y + 3) - soft(x - 2, y - 3)
      const ridge = fine(x + 1, y + 1) - fine(x - 1, y - 1)
      const cast = -Math.max(0, soft(x - 4, y - 6) - soft(x, y)) * 34
      const k = slope * 92 + Math.max(0, ridge) * 46 + Math.min(0, ridge) * 26 + cast + soft(x, y) * 7
      for (let j = 0; j < 3; j++) seal.data[p + j] = Math.max(0, Math.min(255, seal.data[p + j] + k * [1, 0.93, 0.92][j]))
    }
  await write(sharp(await toSharp(seal).png().toBuffer()).trim({ threshold: 0 }), 'seal.webp', { quality: 92 })
}

/** Lift an object off a flat coloured screen: un-mixes the screen from soft edges, so nothing is eaten away. */
function unscreen(img, excess, jasmine = true) {
  const { data, w, h } = img
  const at = (p) => excess(data[p], data[p + 1], data[p + 2])
  // the screen colour drifts a little, so fit a plane to the clean parts of it
  let n = 0, top = 0
  for (let p = 0; p < data.length; p += 44) top = Math.max(top, at(p))
  const S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], T = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
  for (let y = 0; y < h; y += 5) for (let x = 0; x < w; x += 5) {
    const p = (y * w + x) * 4
    if (at(p) < top * 0.72) continue
    const v = [1, x / w, y / h]
    n++
    for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) S[i][j] += v[i] * v[j]; for (let c = 0; c < 3; c++) T[c][i] += v[i] * data[p + c] }
  }
  const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  const D = det(S)
  const coef = T.map((t) => [0, 1, 2].map((k) => det(S.map((r, i) => r.map((v, j) => (j === k ? t[i] : v)))) / D))
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = (y * w + x) * 4
    const bg = coef.map((c) => c[0] + (c[1] * x) / w + (c[2] * y) / h)
    const e = at(p) / excess(...bg)
    const a = e > 0.86 ? 0 : e < 0.22 ? 1 : 1 - (e - 0.22) / 0.64
    if (a > 0 && a < 1) for (let c = 0; c < 3; c++) data[p + c] = Math.max(0, Math.min(255, (data[p + c] - (1 - a) * bg[c]) / a))
    // jasmine picks up the screen in its shadows: bring it back to warm ivory
    const [R, G, B] = [data[p], data[p + 1], data[p + 2]]
    if (!jasmine) {
      // bougainvillea: sage leaves, and pinks eased from magenta to the invitation's dusty rose
      if (R - G > 24) { data[p] = Math.min(255, R * 0.97 + 12); data[p + 1] = G + (255 - G) * 0.13; data[p + 2] = B * 0.9 + 10 }
      else if (G >= R - 6) { data[p] = Math.min(255, R * 1.04 + 8); data[p + 1] = Math.min(255, G * 1.08 + 10); data[p + 2] = B * 0.94 }
    } else if (Math.max(R, B) - G < 34 && Math.max(R, G, B) - Math.min(R, G, B) < 42) {
      const m = (R + G + B) / 3
      data[p] = Math.min(255, m * 1.045 + 5); data[p + 1] = Math.min(255, m * 1.01 + 3); data[p + 2] = m * 0.9
    } else data[p + 2] = Math.min(B, 0.52 * R + 0.44 * G)
    data[p + 3] = a * 255
  }
  return img
}
const blue = (r, g, b) => b - Math.max(r, g)
const magenta = (r, g, b) => Math.min(r, b) - g
/** Cut the screen itself out of an export that has white margins. */
const screenOf = async (f, excess, min) => {
  const i = await raw(f)
  const hit = (x, y) => { const p = (y * i.w + x) * 4; return excess(i.data[p], i.data[p + 1], i.data[p + 2]) > min }
  let t = 0, b = i.h - 1, l = 0, r = i.w - 1
  const row = (y) => { let n = 0; for (let x = 0; x < i.w; x += 8) n += hit(x, y); return n > i.w / 24 }
  const col = (x) => { let n = 0; for (let y = 0; y < i.h; y += 8) n += hit(x, y); return n > i.h / 24 }
  while (!row(t)) t++
  while (!row(b)) b--
  while (!col(l)) l++
  while (!col(r)) r--
  return raw(await sharp(f).extract({ left: l + 5, top: t + 5, width: r - l - 10, height: b - t - 10 }).png().toBuffer())
}
const tight = async (i, box) => {
  let p = sharp(await toSharp(i).png().toBuffer())
  if (box) p = sharp(await p.extract(box).png().toBuffer())
  return sharp(await p.trim({ threshold: 1 }).png().toBuffer())
}
{
  const t = unscreen(await screenOf(path.join(V9, 'toran.png'), blue, 40), blue)
  const piece = async (box, name, width, opt = {}) => write(await grounded((await tight({ ...t }, box)).resize({ width }).modulate({ saturation: opt.sat ?? 0.8, brightness: 1.03 }), 2, 2), name, { quality: 88 })
  await piece({ left: 490, top: 588, width: 130, height: 200 }, 'charm-bell.webp', 110)
  await piece({ left: 1372, top: 588, width: 130, height: 460 }, 'charm-lantern.webp', 110)
  await write(await grounded((await tight(unscreen(await screenOf(path.join(V9, 'roses.png'), blue, 25), blue))).resize({ width: 220 }).modulate({ saturation: 0.92, brightness: 1.03 })), 'rose-cluster.webp', { quality: 88 })
  await write(await grounded((await tight(unscreen(await screenOf(path.join(V9, 'bougainvillea.png'), blue, 60), blue, false))).resize({ width: 900 }).modulate({ saturation: 0.72, brightness: 1.02 })), 'bare-branch.webp', { quality: 84 })
  const bird = unscreen(await screenOf(path.join(V9, 'parrot.png'), magenta, 60), magenta)
  // the neck ring caught the screen: hot pink → dusty rose
  for (let p = 0; p < bird.data.length; p += 4) if (bird.data[p] - bird.data[p + 1] > 40) { const [R, G, B] = bird.data.subarray(p, p + 3), m = (R + G + B) / 3; [0.25, 0.4, 0.75].forEach((k, j) => (bird.data[p + j] += (m - bird.data[p + j]) * k)) }
  await write(await grounded((await tight(bird)).resize({ width: 620 }).modulate({ saturation: 1.35, brightness: 0.94 })), 'parrot.webp', { quality: 84 })
}

/* ── Three moments, five garlands, three illuminated borders, the stage ── */
const runs = (sums, gap, min) => {
  const out = []
  let a = -1, g = 0
  sums.forEach((v, i) => {
    if (v > min) { if (a < 0) a = i; g = 0 } else if (a >= 0 && ++g >= gap) { out.push([a, i - g]); a = -1; g = 0 }
  })
  if (a >= 0) out.push([a, sums.length - 1 - g])
  return out
}
const colSums = (i) => { const s = new Array(i.w).fill(0); for (let y = 0; y < i.h; y++) for (let x = 0; x < i.w; x++) s[x] += i.data[(y * i.w + x) * 4 + 3]; return s }
{
  const img = pigment(await raw(await trimmed(path.join(V8, 'moments.png')), 2400))
  await write(toSharp(pigment(await raw(await trimmed(path.join(V9, 'car.png')), 620))).modulate({ saturation: 0.9 }), 'moment-rukhsati.webp')
  const parts = runs(colSums(img), 40, 700).filter(([a, b]) => b - a > 250)
  console.log('moments', parts.length)
  for (const [i, n] of ['nikkah', 'lunch'].entries()) {
    const [a, b] = parts[i]
    await write(sharp(await sharp(await toSharp(img).extract({ left: a, top: 0, width: b - a, height: img.h }).png().toBuffer()).trim({ threshold: 0 }).toBuffer()).resize({ width: 520 }), `moment-${n}.webp`)
  }
}
{
  // the jasmine strings, and a plain length of the longest one laid flat for the swags
  const img = flood(await raw(await trimmed(path.join(V8, 'garlands.png'))), 246)
  // opaque petals, a touch lighter and creamier than the scan
  for (let p = 0; p < img.data.length; p += 4) {
    const warm = img.data[p] - img.data[p + 1] < 26 ? 1.12 : 0.92 // petals ivory, lotus buds stay pink
    for (let j = 0; j < 3; j++) img.data[p + j] = Math.min(255, 255 - (255 - img.data[p + j]) * [0.8, 0.9, warm][j])
  }
  const parts = runs(colSums(img), 14, 900)
  console.log('garlands', parts.length)
  for (const [i, [a, b]] of parts.entries()) {
    const box = { left: Math.max(0, a - 4), top: 0, width: Math.min(img.w - Math.max(0, a - 4), b - a + 8), height: img.h }
    const cut = await sharp(await toSharp(img).extract(box).png().toBuffer()).trim({ threshold: 0 }).png().toBuffer()
    if ([0, 2, 4].includes(i)) await write(await grounded(sharp(cut).resize({ height: 1000 }), 2.5, 3), `garland-${i + 1}.webp`, { quality: 84 })
    if (i === 2) {
      const m = await sharp(cut).metadata()
      const pad = Math.round(m.width * 0.17)
      await write(sharp(await sharp(cut).extract({ left: pad, top: Math.round(m.height * 0.07), width: m.width - pad * 2, height: Math.round(m.height * 0.78) }).rotate(-90).toBuffer()).resize({ height: 72 }), 'jasmine-rope.webp', { quality: 88 })
    }
  }
}
{
  const f = await sharp(await trimmed(path.join(V8, 'borders.png'))).toBuffer({ resolveWithObject: true })
  const img = await raw(f.data)
  const rows = Array.from({ length: img.h }, (_, y) => { let s = 0; for (let x = 0; x < img.w; x += 4) { const p = (y * img.w + x) * 4; s += Math.min(img.data[p], img.data[p + 1], img.data[p + 2]) < 236 ? 1 : 0 } return s })
  const parts = runs(rows, 12, img.w / 4 / 2)
  console.log('borders', parts.length)
  for (const [i, n] of ['rose', 'sage', 'ivory'].entries()) {
    const [a, b] = parts[i]
    const strip = await raw(await sharp(f.data).extract({ left: 14, top: a + 3, width: img.w - 28, height: b - a - 6 }).resize({ height: 150 }).modulate({ saturation: n === 'sage' ? 1 : 0.94 }).png().toBuffer())
    // the painted ground leans to aqua: turn it to true sage, leaving gold and blossoms alone
    if (n === 'sage') for (let p = 0; p < strip.data.length; p += 4) {
      const [R, G, B] = strip.data.subarray(p, p + 3)
      const k = Math.max(0, Math.min(1, (Math.min(G, B) - R + 9) / 12)), l = (R * 0.3 + G * 0.59 + B * 0.11) / 205
      if (k) [200, 204, 175].forEach((c, j) => (strip.data[p + j] += (Math.min(255, c * l) - strip.data[p + j]) * k))
    }
    await write(toSharp(strip), `border-${n}.webp`, { quality: 90 })
  }
}
await write(toSharp(pigment(await raw(await trimmed(path.join(V8, 'stage.png')), 1100))), 'venue-stage.webp', { quality: 72, alphaQuality: 60 })

/* ── Lace RSVP cards: sage, and the same lace in blush ── */
{
  const img = await raw(await trimmed(path.join(V4, 'lace-oval.png')), 1100)
  for (let p = 0; p < img.data.length; p += 4) {
    const m = Math.min(img.data[p], img.data[p + 1], img.data[p + 2])
    img.data[p + 3] = m > 236 ? 0 : m > 214 ? ((236 - m) / 22) * 255 : 255
  }
  await write(toSharp(img), 'lace-sage.webp')
  const blush = { ...img, data: Buffer.from(img.data) }
  for (let p = 0; p < blush.data.length; p += 4) {
    const l = (blush.data[p] * 0.3 + blush.data[p + 1] * 0.59 + blush.data[p + 2] * 0.11) / 178
    ;[243, 217, 206].forEach((c, j) => (blush.data[p + j] = Math.min(255, c * Math.pow(l, 0.8))))
  }
  await write(toSharp(blush), 'lace-blush.webp')
}

/* ── Paper: the real tooth of the painted card, made to tile ── */
{
  const S = 512, O = 128
  const { data, info } = await sharp(await trimmed(path.join(V4, 'frame-nikkah.png'))).extract({ left: 700, top: 2300, width: S + O, height: S + O }).greyscale().raw().toBuffer({ resolveWithObject: true })
  const low = await sharp(data, { raw: { width: S + O, height: S + O, channels: info.channels } }).blur(22).greyscale().raw().toBuffer({ resolveWithObject: true })
  const hp = (x, y) => data[(y * (S + O) + x) * info.channels] - low.data[(y * (S + O) + x) * low.info.channels]
  const tile = Buffer.alloc(S * S * 3)
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const fx = x < O ? x / O : 1, fy = y < O ? y / O : 1
      const v = (hp(x, y) * fx + (x < O ? hp(x + S, y) * (1 - fx) : 0)) * fy + (y < O ? (hp(x, y + S) * fx + (x < O ? hp(x + S, y + S) * (1 - fx) : 0)) * (1 - fy) : 0)
      tile.fill(Math.max(0, Math.min(255, 250 + v * 0.5)), (y * S + x) * 3, (y * S + x) * 3 + 3)
    }
  await write(sharp(tile, { raw: { width: S, height: S, channels: 3 } }), 'paper.webp', { quality: 80 })
}

/* ── Kept from earlier rounds ── */
{
  // printed into the sage card: multiplied here once, instead of on the phone
  const i = await raw(await sharp(await toSharp(flood(await raw(await agFile('walima_mughal_pavilion_'), 1000), 240)).png().toBuffer()).trim({ threshold: 0 }).png().toBuffer())
  for (let p = 0; p < i.data.length; p += 4) [232, 235, 219].forEach((c, j) => (i.data[p + j] = (i.data[p + j] * c) / 255))
  await write(toSharp(i), 'walima-pavilion.webp')
}
await write(sharp(await toSharp(flood(await raw(await trimmed(path.join(CANVA, 'shendi-still-life.png')), 900), 238)).png().toBuffer()).trim({ threshold: 0 }), 'shendi-still-life.webp')
await write(toSharp(pigment(await raw(await trimmed(path.join(CANVA, 'parrots-flight.png')), 700))), 'parrots-flight.webp')
await write(sharp(await toSharp(flood(await raw(await trimmed(path.join(CANVA, 'parrot-roundel.png')), 700), 240)).png().toBuffer()).trim({ threshold: 0 }), 'parrot-roundel.webp')
{
  const b = await raw(await trimmed(path.join(CANVA, 'carnation-boota.png')), 640)
  // brick-red petals → rose pink
  for (let p = 0; p < b.data.length; p += 4) {
    const [r, g, bl] = [b.data[p], b.data[p + 1], b.data[p + 2]]
    const k = Math.max(0, Math.min(1, (r - g - 26) / 40))
    b.data[p] = r + (255 - r) * 0.2 * k
    b.data[p + 1] = g + (255 - g) * 0.12 * k
    b.data[p + 2] = bl + (r - bl) * 0.42 * k
  }
  await write(toSharp(pigment(b)), 'carnation-boota.webp')
}
await write(toSharp(pigment(await raw(await agFile('naturals_amphitheatre_vignette_'), 900))).trim({ threshold: 0 }), 'venue-naturals.webp', { quality: 76, alphaQuality: 60 })

/* ── Bismillah: Scheherazade's compact ligature (U+FDFD), never drawn by an image model ── */
await chromeShot('<link rel=stylesheet href="https://fonts.googleapis.com/css2?family=Scheherazade+New&display=block"><div style="font:400px/1.8 Scheherazade New;text-align:center">\uFDFD</div>', '1600,900', '/tmp/dw-bis.png')
await write(toSharp(await ink(await sharp('/tmp/dw-bis.png').trim({ threshold: 20 }).toBuffer())).resize({ width: 640 }), 'bismillah.webp', { alphaQuality: 100 })

/* ── Real relief: lettering struck into paper, as light and shade that sits on any stock ── */
/** `mask`: dark art on white. `ink`: colour + strength pressed into the hollow (0 = blind emboss). */
async function relief(mask, name, { soft = 3, fine = 1, depth = 1, raised = true, ink: tone = [0, 0, 0], shade = tone.map((v) => v * 0.45), fill = 0, width, crop }) {
  const base = await sharp(mask).flatten({ background: '#fff' }).greyscale().negate().extractChannel(0).raw().toBuffer({ resolveWithObject: true })
  const { width: w, height: h } = base.info
  const field = async (b) => {
    const r = await sharp(base.data, { raw: { width: w, height: h, channels: 1 } }).blur(b).extractChannel(0).raw().toBuffer()
    return (x, y) => r[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))] / 255
  }
  const A = await field(soft), B = await field(fine)
  const o = Buffer.alloc(w * h * 4)
  const s1 = Math.max(1, Math.round(soft)), dir = raised ? 1 : -1
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = (y * w + x) * 4
    const slope = ((A(x + s1, y + s1) - A(x - s1, y - s1)) * 0.62 + (B(x + 1, y + 1) - B(x - 1, y - 1)) * 0.5) * depth * dir
    const inkA = (base.data[y * w + x] / 255) * fill
    const l = Math.max(0, slope), d = Math.min(0.62, Math.max(0, -slope) * 0.72)
    // over(light/shade, ink)
    const top = l > 0 ? Math.min(0.95, l) : d
    const col = l > 0 ? [255, 253, 246] : shade
    const a = top + inkA * (1 - top)
    for (let c = 0; c < 3; c++) o[p + c] = a ? (col[c] * top + tone[c] * inkA * (1 - top)) / a : 0
    o[p + 3] = a * 255
  }
  let done = sharp(o, { raw: { width: w, height: h, channels: 4 } })
  if (crop) done = sharp(await done.extract(crop).png().toBuffer())
  await write(done.resize({ width }), name, { quality: 92, alphaQuality: 100 })
}
{
  globalThis.window ??= { location: { pathname: '/' } } // content.ts reads the address to pick a guest list
  const { shendi, walima } = (await runnerImport(path.join(ROOT, 'src/content.ts'))).module
  const fonts = '<link rel=stylesheet href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700&family=Pinyon+Script&display=block">'
  const css = '<style>*{margin:0}body{font:600 60px/1.1 Cormorant Garamond;font-variant-numeric:lining-nums;text-align:center;-webkit-font-smoothing:antialiased}h3{font:400 170px/1.1 Pinyon Script;-webkit-text-stroke:2.4px #000}b{font-weight:700;font-size:76px;letter-spacing:.01em;display:block;-webkit-text-stroke:.8px #000}.r{display:flex;justify-content:center}.r p{width:460px}</style>'
  const plate = async (html, size, name, opt) => {
    await chromeShot(fonts + css + html, size, `/tmp/dw-${name}.png`)
    await relief(await sharp(`/tmp/dw-${name}.png`).toBuffer(), `${name}.webp`, opt)
  }
  const people = (ev) => `<div class=r>${ev.rsvp.map((c) => `<p>${c.name}<b>${c.display}</b></p>`).join('')}</div>`
  // the heading swells out of the sheet; names and numbers are struck into it with ink so they stay readable
  await plate('<h3 style="padding:20px 0">Kindly RSVP</h3>', '1000,230', 'rsvp-title-sage', { soft: 4, fine: 1.4, depth: 1.5, ink: [58, 76, 50], fill: 0.42, width: 760 })
  await plate(`<style>.r{flex-wrap:wrap}.r p{width:494px}.r p:nth-child(3){margin-top:30px}b{font-size:72px}</style><div style="padding:14px 0">${people(shendi)}</div>`, '1000,366', 'rsvp-people-sage', { soft: 1.6, fine: 0.8, depth: 0.9, raised: false, ink: [44, 60, 38], fill: 0.88, width: 1000 })
  await plate('<h3 style="padding:20px 0">Kindly RSVP</h3>', '1000,230', 'rsvp-title-blush', { soft: 4, fine: 1.4, depth: 1.5, ink: [168, 88, 104], fill: 0.5, width: 760 })
  await plate(`<style>.r{display:block}.r p{width:auto}.r p+p{margin-top:34px}</style><div style="padding:14px 0">${people(walima)}</div>`, '1000,374', 'rsvp-people-blush', { soft: 1.6, fine: 0.8, depth: 0.9, raised: false, ink: [122, 54, 70], fill: 0.88, width: 1000 })

  // the couple's mark, blind embossed inside a beaded oval plate
  const W = 1000, H = 1200, beads = 84
  const ov = (rx, ry, sw) => `<ellipse cx="500" cy="600" rx="${rx}" ry="${ry}" fill="none" stroke="#000" stroke-width="${sw}"/>`
  let dots = ''
  // beads evenly spaced along the oval
  const P = Array.from({ length: 2001 }, (_, i) => { const t = (i / 2000) * Math.PI * 2; return [500 + 392 * Math.cos(t), 600 + 492 * Math.sin(t)] })
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
  for (let k = 0, i = 0; k < beads; k++) { while (L[i] < (k / beads) * L.at(-1)) i++; dots += `<circle cx="${P[i][0].toFixed(1)}" cy="${P[i][1].toFixed(1)}" r="9.5"/>` }
  const frame = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#fff"/>${ov(430, 530, 13)}${ov(358, 458, 5)}${dots}</svg>`)
  const mono = await sharp(await sharp(out('monogram.webp')).trim({ threshold: 40 }).toBuffer()).resize({ width: 560 }).png().toBuffer()
  const mh = (await sharp(mono).metadata()).height
  const plateArt = await sharp(frame).composite([{ input: mono, left: 220, top: Math.round(600 - mh / 2) }]).png().toBuffer()
  await relief(plateArt, 'emboss-dw.webp', { soft: 5, fine: 1.8, depth: 1.45, ink: [176, 120, 116], shade: [122, 84, 68], fill: 0.12, width: 600 })

  // the closed card's paper: a faint Mughal jaal struck into the sheet, and a shamsa behind the seal
  const { jaalTile } = await import('../src/textile.ts')
  const jaal = decodeURIComponent(jaalTile({ ground: '#fff', line: '#000', head: '#000', leaf: '#000', accent: '#fff' }).slice(24, -2)).replace(/filter="url\(#p\)"/, '')
  const [tw, th] = [288, 416]
  const cell = await sharp(Buffer.from(jaal.replace('width="72" height="104"', `width="${tw}" height="${th}"`))).png().toBuffer()
  const nine = await sharp({ create: { width: tw * 3, height: th * 3, channels: 3, background: '#fff' } })
    .composite([0, 1, 2].flatMap((x) => [0, 1, 2].map((y) => ({ input: cell, left: x * tw, top: y * th })))).png().toBuffer()
  await relief(nine, 'emboss-jaal.webp', { soft: 3, fine: 1.4, depth: 1.1, ink: [190, 160, 130], shade: [140, 108, 84], width: tw, crop: { left: tw, top: th, width: tw, height: th } })
}
