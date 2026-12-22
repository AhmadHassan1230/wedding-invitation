import { useEffect, useRef } from 'react'
import { outline, type ShapeKind } from './geometry'

const strips = new Map<string, Promise<{ img: HTMLImageElement; gold: HTMLCanvasElement }>>()

/** Loads a border strip and lifts its gold into a separate highlight layer. */
function strip(src: string) {
  let p = strips.get(src)
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image()
      img.onerror = reject
      img.onload = () => {
        const gold = document.createElement('canvas')
        gold.width = img.width
        gold.height = img.height
        const g = gold.getContext('2d')!
        g.drawImage(img, 0, 0)
        const d = g.getImageData(0, 0, img.width, img.height)
        for (let i = 0; i < d.data.length; i += 4) {
          const [r, gr, b] = [d.data[i], d.data[i + 1], d.data[i + 2]]
          // gold: warm, clearly yellow; brighter where the relief already faces the light
          const yellow = Math.min(r, gr) - b
          const isGold = r >= gr && r - gr < 70 && yellow > 34
          d.data[i + 3] = isGold ? Math.min(255, (yellow - 34) * 3.2) * (0.25 + 0.75 * Math.min(1, r / 205)) : 0
          d.data[i] = 255
          d.data[i + 1] = 243
          d.data[i + 2] = 206
        }
        g.putImageData(d, 0, 0)
        resolve({ img, gold })
      }
      img.src = src
    })
    strips.set(src, p)
  }
  return p
}

type Props = { src: string; shape: ShapeKind; w: number; h: number; inset: number; band: number }

/**
 * A painted, gold-embossed margin bent around any die-cut outline. The strip is laid in
 * thin slices along the shape and mirrored about its top centre, like a hand-set border.
 * A second canvas holds only the lit gold; it is painted once and simply fades, which costs a phone nothing.
 */
export function Illumination({ src, shape, w, h, inset, band }: Props) {
  const base = useRef<HTMLCanvasElement>(null)
  const shine = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let live = true
    void strip(src).then(({ img, gold }) => {
      if (!live || !base.current || !shine.current) return
      const dpr = 2
      const pts = outline(shape, w, h, inset + band / 2, 1)
      const n = pts.length
      let top = 0
      pts.forEach((p, i) => {
        if (p[1] < pts[top][1] - 0.01 || (Math.abs(p[1] - pts[top][1]) <= 0.01 && Math.abs(p[0] - w / 2) < Math.abs(pts[top][0] - w / 2))) top = i
      })
      const acc = [0]
      for (let i = 1; i <= n; i++) {
        const a = pts[(top + i - 1) % n]
        const b = pts[(top + i) % n]
        acc.push(acc[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]))
      }
      const total = acc[n]
      const k = img.height / band
      // whole number of mirrored repeats on each side, so the pattern closes at the foot
      const half = total / 2
      // each repeat runs from the heart of one flower to the heart of another, so mirrors join cleanly
      const name = src.replace(/.*border-(\w+).*/, '$1')
      const [from, to] = RUN[name].map((f) => f * img.width)
      const rep = half / Math.max(1, Math.round(half / ((to - from) / k)))
      const kx = (to - from) / rep
      for (const [cv, art] of [
        [base.current, img],
        [shine.current, gold],
      ] as const) {
        const q = art === img ? dpr : 1.25
        cv.width = w * q
        cv.height = h * q
        const c = cv.getContext('2d')!
        c.scale(q, q)
        for (let i = 0; i < n; i++) {
          const p = pts[(top + i) % n]
          const a = pts[(top + i - 3 + n) % n]
          const b = pts[(top + i + 3) % n]
          const s = Math.min(acc[i], total - acc[i])
          const odd = Math.floor(s / rep) % 2 === 1
          const u = odd ? rep - (s % rep) : s % rep
          const flip = odd !== acc[i] > half // painted against the direction of travel
          c.save()
          c.translate(p[0], p[1])
          c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]))
          if (flip) c.scale(-1, 1)
          const sx = Math.min(img.width - 2 * kx - 1, Math.max(0, from + (u - 1) * kx))
          c.drawImage(art, sx, 0, 2 * kx, img.height, -1, -band / 2, 2.2, band)
          c.restore()
        }
        // square corner blocks, as a binder would lay them
        const cs = band
        const corners: [number, number, number][] = [
          [inset, h - inset - cs, 0],
          [w - inset - cs, h - inset - cs, 1],
        ]
        if (shape === 'rect') corners.push([inset, inset, 0], [w - inset - cs, inset, 1])
        for (const [x, y, flip] of corners) {
          c.save()
          c.translate(x + cs / 2, y + cs / 2)
          if (flip) c.scale(-1, 1)
          c.clearRect(-cs / 2, -cs / 2, cs, cs)
          c.drawImage(art, CORNER[name] * img.width - img.height / 2, 0, img.height, img.height, -cs / 2, -cs / 2, cs, cs)
          if (cv === base.current) {
            c.strokeStyle = '#a8854e'
            c.lineWidth = 0.9
            c.strokeRect(-cs / 2 + 0.4, -cs / 2 + 0.4, cs - 0.8, cs - 0.8)
          }
          c.restore()
        }
        if (cv === shine.current) {
          // soft diagonal bands of light across the gilding
          c.globalCompositeOperation = 'destination-in'
          const g = c.createLinearGradient(0, 0, w * 0.55, h)
          for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(0,0,0,${i % 4 === 2 ? 1 : i % 2 ? 0.3 : 0})`)
          c.save()
          c.fillStyle = g
          c.fillRect(0, 0, w, h)
          c.restore()
        }
      }
    })
    return () => {
      live = false
    }
  }, [src, shape, w, h, inset, band])

  return (
    <>
      <canvas ref={base} className="illum" style={{ width: w, height: h }} />
      <canvas ref={shine} className="illum illum--shine" style={{ width: w, height: h }} />
    </>
  )
}
/** Where a whole flower sits in each strip (fraction of its width), for the corner blocks. */
const CORNER: Record<string, number> = { rose: 0.51, sage: 0.496, ivory: 0.497 }
/** The stretch of each strip that is repeated, flower heart to flower heart. */
const RUN: Record<string, number[]> = { rose: [0.074, 0.94], sage: [0.1445, 0.854], ivory: [0.055, 0.942] }
