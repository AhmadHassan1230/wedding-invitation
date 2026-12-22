import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { capHeight, deckle, outline, stations, toPath, type ShapeKind } from './geometry'
import { cutTo, picture } from './legacy'
import { Illumination } from './Illumination'


/* ───────────────────────── Shared SVG defs ───────────────────────── */

/** Gold foil gradient and block-print ink texture, referenced by every inline SVG. */
export function Defs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a17d47" />
          <stop offset=".32" stopColor="#e6d29c" />
          <stop offset=".52" stopColor="#ad8a52" />
          <stop offset=".78" stopColor="#dcc38b" />
          <stop offset="1" stopColor="#97743f" />
        </linearGradient>
        <linearGradient id="gold-soft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9c08a" />
          <stop offset="1" stopColor="#a8854e" />
        </linearGradient>
        {/* Kashi-kari tile, after the eight-pointed stars of Wazir Khan's mosque */}
        <pattern id="kashi" width="18" height="18" patternUnits="userSpaceOnUse">
          <rect width="18" height="18" fill="#f4ede1" />
          <g transform="translate(9 9)">
            <rect x="-4.6" y="-4.6" width="9.2" height="9.2" fill="#93a48a" />
            <rect x="-4.6" y="-4.6" width="9.2" height="9.2" fill="#93a48a" transform="rotate(45)" />
            <circle r="2.7" fill="#f4ede1" />
            <circle r="1.3" fill="#c98791" />
          </g>
          <g fill="#c98791">
            <path d="M0 -2.6 L2.6 0 L0 2.6 L-2.6 0Z" />
            <path d="M18 -2.6 L20.6 0 L18 2.6 L15.4 0Z" />
            <path d="M0 15.4 L2.6 18 L0 20.6 L-2.6 18Z" />
            <path d="M18 15.4 L20.6 18 L18 20.6 L15.4 18Z" />
          </g>
          <path d="M9 0 V2 M9 16 V18 M0 9 H2 M16 9 H18" stroke="#c9a66b" strokeWidth=".8" />
        </pattern>
        <pattern id="kashi-2x" href="#kashi" patternTransform="scale(2)" />
      </defs>
    </svg>
  )
}

/* ───────────────────────── Printed motifs along a path ───────────────────────── */

type Station = { x: number; y: number; a: number }

const rot = (s: Station, x: number, y: number) => {
  const r = (s.a * Math.PI) / 180
  const c = Math.cos(r)
  const n = Math.sin(r)
  return [s.x + x * c - y * n, s.y + x * n + y * c]
}
const P = (s: Station, x: number, y: number) => {
  const [px, py] = rot(s, x, y)
  return `${px.toFixed(1)} ${py.toFixed(1)}`
}

/** Kangura: a row of small triangles pointing into the card. */
function kanguraPath(st: Station[], s = 3) {
  return st.map((p) => `M${P(p, -s, 0)}L${P(p, s, 0)}L${P(p, 0, s * 1.25)}Z`).join('')
}
/** Five-petal buti. */
function butiPath(st: Station[], r = 1.45, R = 2.15) {
  let d = ''
  for (const p of st) {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 - Math.PI / 2
      const [cx, cy] = rot(p, Math.cos(a) * R, Math.sin(a) * R)
      d += `M${(cx - r).toFixed(1)} ${cy.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
    }
  }
  return d
}
function dotPath(st: Station[], r = 0.85) {
  return st
    .map((p) => `M${(p.x - r).toFixed(1)} ${p.y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`)
    .join('')
}
/** A pair of leaves springing from the bel line. */
function leafPath(st: Station[], k = 1) {
  return st
    .map(
      (p) =>
        `M${P(p, -1 * k, 0)}Q${P(p, -4 * k, -3.4 * k)} ${P(p, -7 * k, -1.2 * k)}Q${P(p, -3.6 * k, 0.2 * k)} ${P(p, -1 * k, 0)}Z` +
        `M${P(p, 1 * k, 0)}Q${P(p, 4 * k, 3.4 * k)} ${P(p, 7 * k, 1.2 * k)}Q${P(p, 3.6 * k, -0.2 * k)} ${P(p, 1 * k, 0)}Z`,
    )
    .join('')
}

/** Tash'ir: a small gold flowering plant, as painted in Mughal album margins. */
function plantPath(st: Station[]) {
  return st
    .map(
      (p) =>
        `M${P(p, -0.45, -10)}L${P(p, 0.45, -10)}L${P(p, 0.3, 4)}L${P(p, -0.3, 4)}Z` +
        `M${P(p, 0, -4.5)}Q${P(p, -5, -7)} ${P(p, -6.5, -1.5)}Q${P(p, -3, -2.6)} ${P(p, 0, -2.4)}Z` +
        `M${P(p, 0, -1.4)}Q${P(p, 5, -3.6)} ${P(p, 6.5, 1.6)}Q${P(p, 3, 0.4)} ${P(p, 0, 0.6)}Z` +
        `M${P(p, 0, 9.4)}C${P(p, -3.8, 8.4)} ${P(p, -4.2, 3.6)} ${P(p, -2.7, 2.3)}L${P(p, -1.2, 4.6)}L${P(p, 0, 1.8)}L${P(p, 1.2, 4.6)}L${P(p, 2.7, 2.3)}C${P(p, 4.2, 3.6)} ${P(p, 3.8, 8.4)} ${P(p, 0, 9.4)}Z`,
    )
    .join('')
}

type Stock = 'ivory' | 'blush' | 'sage' | 'sage-deep'
type Border = 'gilt' | 'full' | 'simple' | 'none' | 'hashiya' | 'kashi'

const INKS: Record<Stock, { a: string; b: string; c: string }> = {
  ivory: { a: '#c08791', b: '#8f9e85', c: '#b07580' },
  blush: { a: '#b0707c', b: '#8a9a80', c: '#f7ece6' },
  sage: { a: '#c48a92', b: '#f5efe3', c: '#b98089' },
  'sage-deep': { a: '#f3e6df', b: '#f7f1e6', c: '#c78f97' },
}

export const GILT = 27

/** The card's shadow, painted once at low resolution. A live blur would be recomputed every frame the card moves. */
function Shadow({ d, w, h }: { d: string; w: number; h: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const cv = ref.current!
    const k = 0.5
    cv.width = (w + 60) * k
    cv.height = (h + 60) * k
    const c = cv.getContext('2d')!
    c.setTransform(k, 0, 0, k, 30 * k, 30 * k)
    // drawn far to the left, so only its shadow lands on the canvas
    c.shadowColor = 'rgba(92,58,50,.34)'
    c.shadowBlur = 20 * k
    c.shadowOffsetX = 4000 * k
    c.shadowOffsetY = 8 * k
    c.translate(-4000, 0)
    c.fill(new Path2D(d))
  }, [d, w, h])
  return <canvas ref={ref} className="card__shadow" style={{ width: w + 60, height: h + 60 }} />
}

/* ───────────────────────── Card ───────────────────────── */

type CardProps = {
  shape?: ShapeKind
  stock?: Stock
  border?: Border
  zar?: boolean
  deckled?: boolean
  tilt?: number
  className?: string
  style?: CSSProperties
  children?: ReactNode
  label?: string
  /** Things that sit on the card but outside its die-cut (ribbon, eyelet tie). */
  extra?: ReactNode
  /** Print scale for the border (2 for the 1080 px WhatsApp cards). */
  k?: number
  /** Strip in public/art for a `gilt` border. */
  band?: string
}

/** A die-cut piece of stationery with a block-printed border that follows its outline. */
export function Card({
  shape = 'rect',
  stock = 'ivory',
  border = 'full',
  zar = false,
  deckled = false,
  tilt = 0,
  className = '',
  style,
  children,
  label,
  extra,
  k = 1,
  band,
}: CardProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const w = Math.round(el.offsetWidth)
      const h = Math.round(el.offsetHeight)
      setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const geo = useMemo(() => {
    if (!size || size.w < 40) return null
    const { w, h } = size
    let edge = outline(shape, w, h, 0, 2.5)
    if (deckled) edge = deckle(edge, w * 0.013 + h * 0.007)
    const bands: ReactNode[] = []
    const ink = INKS[stock]
    if (border !== 'none') {
      const o = (d: number, step = 3) => outline(shape, w, h, d * k, step * Math.max(1, k * 0.8))
      if (border === 'gilt') {
        // the painted strip itself is drawn by <Illumination>; these are its hand-ruled companions
        const inn = 9 + GILT
        const teeth = stations(o(inn + 3), 9 * k)
        bands.push(
          <path key="o1" d={toPath(o(4))} fill="none" stroke="url(#gold)" strokeWidth={0.8 * k} />,
          <path key="i1" d={toPath(o(inn))} fill="none" stroke="url(#gold)" strokeWidth={1.1 * k} />,
          <path key="tl" d={teeth.map((t) => `M${P(t, -4.5 * k, 0)}Q${P(t, 0, 6.4 * k)} ${P(t, 4.5 * k, 0)}`).join('')} fill="none" stroke="url(#gold)" strokeWidth={0.75 * k} />,
          <path key="td" d={dotPath(teeth.map((t) => { const [x, y] = rot(t, 0, 5.6 * k); return { ...t, x, y } }), 0.95 * k)} fill={ink.a} />,
          <path key="tb" d={dotPath(teeth.map((t) => { const [x, y] = rot(t, 0, 1.3 * k); return { ...t, x, y } }), 0.7 * k)} fill={ink.b} />,
        )
      } else if (border === 'full') {
        const kang = stations(o(4.5), 8.5 * k)
        const bel = o(16.5)
        const belSt = stations(bel, 12 * k)
        bands.push(
          <path key="k" d={kanguraPath(kang, 3 * k)} fill={ink.b} opacity=".85" />,
          <path key="g1" d={toPath(o(10))} fill="none" stroke="url(#gold)" strokeWidth={1 * k} />,
          <path key="bl" d={toPath(bel)} fill="none" stroke={ink.b} strokeWidth={0.7 * k} opacity=".8" />,
          <path key="lf" d={leafPath(belSt.filter((_, i) => i % 2), k)} fill={ink.b} />,
          <path key="bt" d={butiPath(belSt.filter((_, i) => i % 2 === 0), 1.45 * k, 2.15 * k)} fill={ink.a} />,
          <path key="bc" d={dotPath(belSt.filter((_, i) => i % 2 === 0), 0.75 * k)} fill="url(#gold-soft)" />,
          <path key="dt" d={dotPath(stations(o(23), 5.5 * k), 0.9 * k)} fill={ink.c} />,
          <path key="g2" d={toPath(o(27))} fill="none" stroke="url(#gold)" strokeWidth={0.6 * k} opacity=".9" />,
        )
      } else if (border === 'hashiya') {
        // Illuminated margin: a gold islimi (scrolling arabesque vine) on dyed paper,
        // with a flowering plant at each crest, between coloured jadval rulings
        const dense = stations(o(18), 2.2)
        const lambda = 38
        const A = 5.6
        let vine = ''
        const up: Station[] = []
        const down: Station[] = []
        const leaves: Station[] = []
        dense.forEach((st, i) => {
          const dist = i * 2.2
          const ph = (2 * Math.PI * dist) / lambda
          vine += `${i ? 'L' : 'M'}${P(st, 0, A * Math.sin(ph))}`
          const prev = (2 * Math.PI * (dist - 2.2)) / lambda
          const crossed = (q: number) => Math.floor((prev - q) / (2 * Math.PI)) !== Math.floor((ph - q) / (2 * Math.PI))
          if (i && crossed(Math.PI / 2)) up.push({ ...st })
          if (i && crossed((3 * Math.PI) / 2)) down.push({ ...st, a: st.a + 180 })
          if (i && (crossed(0) || crossed(Math.PI))) leaves.push(st)
        })
        // Crest flowers sit on the vine, opening away from it
        const crest = (list: Station[], sign: number) =>
          list.map((st) => {
            const r = (st.a * Math.PI) / 180
            return { ...st, x: st.x - Math.sin(r) * A * 0.2 * sign, y: st.y + Math.cos(r) * A * 0.2 * sign }
          })
        bands.push(
          <path key="band" d={toPath(o(5)) + toPath(o(31))} fillRule="evenodd" fill={band ?? '#eedbd2'} />,
          <path key="vine" d={vine} fill="none" stroke="url(#gold)" strokeWidth="1.05" />,
          <path key="lv" d={leafPath(leaves)} fill="url(#gold)" opacity=".9" />,
          <path key="pu" d={plantPath(crest(up, 1).map((s2) => ({ ...s2 })))} fill="url(#gold)" transform="" />,
          <path key="pd" d={butiPath(crest(down, -1), 1.3, 1.9)} fill={ink.a} />,
          <path key="pdc" d={dotPath(crest(down, -1), 0.8)} fill="url(#gold-soft)" />,
          <path key="j1" d={toPath(o(5))} fill="none" stroke="url(#gold)" strokeWidth="1.5" />,
          <path key="j2" d={toPath(o(7.6))} fill="none" stroke={ink.a} strokeWidth=".7" />,
          <path key="j3" d={toPath(o(31))} fill="none" stroke="url(#gold)" strokeWidth="1.1" />,
          <path key="j4" d={toPath(o(33.6))} fill="none" stroke={ink.b} strokeWidth=".8" />,
          <path key="j5" d={dotPath(stations(o(36.4), 5.2), 0.8)} fill={ink.a} />,
        )
      } else if (border === 'kashi') {
        // A frieze of kashi-kari tile set along the die-cut, between gold rules
        bands.push(
          <path key="tile" d={toPath(o(4)) + toPath(o(22))} fillRule="evenodd" fill={k > 1 ? 'url(#kashi-2x)' : 'url(#kashi)'} />,
          <path key="g1" d={toPath(o(4))} fill="none" stroke="url(#gold)" strokeWidth={1.5 * k} />,
          <path key="g2" d={toPath(o(22))} fill="none" stroke="url(#gold)" strokeWidth={1.2 * k} />,
          <path key="dt" d={dotPath(stations(o(26), 5.4 * k), 0.85 * k)} fill={ink.a} />,
          <path key="s" d={toPath(o(29.5))} fill="none" stroke="url(#gold)" strokeWidth={0.6 * k} />,
        )
      } else {
        bands.push(
          <path key="g1" d={toPath(o(8))} fill="none" stroke="url(#gold)" strokeWidth="1" />,
          <path key="dt" d={dotPath(stations(o(13), 5.5), 0.85)} fill={ink.a} />,
          <path key="s" d={toPath(o(17.5))} fill="none" stroke={ink.b} strokeWidth=".7" />,
        )
      }
    }
    return { clip: toPath(edge), bands, w, h }
  }, [size, shape, stock, border, deckled, k, band])

  const cap = size ? capHeight(shape, size.w) : 0

  return (
    <div
      className={`card card--${shape} stock--${stock}${geo ? ' is-cut' : ''} ${className}`}
      style={{ '--tilt': `${tilt}deg`, '--cap': `${cap}px`, ...style } as CSSProperties}
      data-card
      aria-label={label}
      role={label ? 'group' : undefined}
    >
      {geo && <Shadow d={geo.clip} w={geo.w} h={geo.h} />}
      {extra}
      <div ref={ref} className="card__body" style={geo ? cutTo(geo.clip, geo.w, geo.h) : undefined}>
        <div className="card__paper" aria-hidden="true" />
        {zar && <div className="card__zar" aria-hidden="true" />}
        {geo && border === 'gilt' && band && <Illumination src={picture(`art/border-${band}`)} shape={shape} w={geo.w} h={geo.h} inset={6.5 * k} band={GILT * k} />}
        {geo && (
          <svg className="card__print" width={geo.w} height={geo.h} viewBox={`0 0 ${geo.w} ${geo.h}`} aria-hidden="true">
            <g>{geo.bands}</g>
          </svg>
        )}
        <div className="card__content">{children}</div>
      </div>
    </div>
  )
}

