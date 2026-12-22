// Die-cut shapes for the stationery suite.
//
// Every card is drawn as a closed outline at a given inset `d`, so the paper
// edge (d = 0) and each printed border band (d = 8, 14, 20 …) follow the same
// shape — a printed border that hugs a cusped arch, a scalloped tag or an oval.

export type ShapeKind = 'rect' | 'arch' | 'cusped' | 'scallop' | 'oval'

export type Pt = [number, number]

/** Height of the decorative top (arch cap) for a shape, used to pad content below it. */
export function capHeight(kind: ShapeKind, w: number) {
  if (kind === 'arch') return w / 2
  if (kind === 'cusped') return w * 0.46
  return 0
}

/* ───────── base curves ───────── */

function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ]
}

/** Resample a polyline at a roughly even spacing; returns points and cumulative lengths. */
function resample(pts: Pt[], step: number) {
  const out: Pt[] = [pts[0]]
  let carry = 0
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]
    const [x1, y1] = pts[i]
    const seg = Math.hypot(x1 - x0, y1 - y0)
    let t = step - carry
    while (t <= seg) {
      out.push([x0 + ((x1 - x0) * t) / seg, y0 + ((y1 - y0) * t) / seg])
      t += step
    }
    carry = seg - (t - step)
  }
  return out
}

function lengthOf(pts: Pt[]) {
  let l = 0
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
  return l
}

/** Push each point outward (relative to travel direction, clockwise outline) by f(s), s ∈ [0,1]. */
function bulge(pts: Pt[], f: (s: number) => number): Pt[] {
  const total = lengthOf(pts) || 1
  let acc = 0
  return pts.map((p, i) => {
    if (i > 0) acc += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(pts.length - 1, i + 1)]
    const tx = b[0] - a[0]
    const ty = b[1] - a[1]
    const len = Math.hypot(tx, ty) || 1
    // For a clockwise outline in screen space, outward normal = (ty, -tx)
    const k = f(acc / total)
    return [p[0] + (ty / len) * k, p[1] - (tx / len) * k]
  })
}

function line(a: Pt, b: Pt, n = 2): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i <= n; i++) out.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n])
  return out
}

function arc(cx: number, cy: number, r: number, a0: number, a1: number, n = 24): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r])
  }
  return out
}

/** Clockwise rounded rectangle starting at the top-left corner. */
function roundRect(x: number, y: number, w: number, h: number, r: number): Pt[] {
  r = Math.max(0, Math.min(r, w / 2, h / 2))
  return [
    ...arc(x + r, y + r, r, Math.PI, Math.PI * 1.5, 6),
    ...line([x + r, y], [x + w - r, y]),
    ...arc(x + w - r, y + r, r, -Math.PI / 2, 0, 6),
    ...line([x + w, y + r], [x + w, y + h - r]),
    ...arc(x + w - r, y + h - r, r, 0, Math.PI / 2, 6),
    ...line([x + w - r, y + h], [x + r, y + h]),
    ...arc(x + r, y + h - r, r, Math.PI / 2, Math.PI, 6),
    ...line([x, y + h - r], [x, y + r]),
  ]
}

/* ───────── shapes ───────── */

export function outline(kind: ShapeKind, w: number, h: number, d = 0, step = 3): Pt[] {
  const r = Math.max(1, 5 - d * 0.2)
  switch (kind) {
    case 'rect':
      return resample(roundRect(d, d, w - 2 * d, h - 2 * d, r), step)

    case 'oval': {
      const pts = arc(w / 2, h / 2, 1, -Math.PI / 2, Math.PI * 1.5, 220).map(
        ([x, y]) => [w / 2 + (x - w / 2) * (w / 2 - d), h / 2 + (y - h / 2) * (h / 2 - d)] as Pt,
      )
      return resample(pts, step)
    }

    case 'arch': {
      const R = w / 2 - d
      const cy = w / 2
      const pts: Pt[] = [
        ...arc(w / 2, cy, R, Math.PI, Math.PI * 2, 90),
        ...line([w - d, cy], [w - d, h - d - r]),
        ...arc(w - d - r, h - d - r, r, 0, Math.PI / 2, 6),
        ...line([w - d - r, h - d], [d + r, h - d]),
        ...arc(d + r, h - d - r, r, Math.PI / 2, Math.PI, 6),
        ...line([d, h - d - r], [d, cy]),
      ]
      return resample(pts, step)
    }

    case 'cusped': {
      // A pointed Mughal arch with three foils on each flank. The foils shrink as
      // the inset grows so nested border bands stay clean at the cusps.
      const ys = capHeight('cusped', w)
      const apex: Pt = [w / 2, d]
      const sL: Pt = [d, ys]
      const sR: Pt = [w - d, ys]
      const rise = ys - d
      const left: Pt[] = []
      const right: Pt[] = []
      for (let i = 0; i <= 80; i++) {
        const t = i / 80
        left.push(cubic(sL, [d, ys - rise * 0.62], [w / 2 - (w / 2 - d) * 0.42, d + rise * 0.1], apex, t))
        right.push(cubic(apex, [w / 2 + (w / 2 - d) * 0.42, d + rise * 0.1], [w - d, ys - rise * 0.62], sR, t))
      }
      const depth = Math.max(0, 8 - d * 0.22)
      const foils = 3
      const L = bulge(resample(left, step), (s) => depth * Math.abs(Math.sin(Math.PI * foils * s)))
      const Rr = bulge(resample(right, step), (s) => depth * Math.abs(Math.sin(Math.PI * foils * s)))
      const pts: Pt[] = [
        ...L,
        ...Rr,
        ...line([w - d, ys], [w - d, h - d - r], 4),
        ...arc(w - d - r, h - d - r, r, 0, Math.PI / 2, 6),
        ...line([w - d - r, h - d], [d + r, h - d], 4),
        ...arc(d + r, h - d - r, r, Math.PI / 2, Math.PI, 6),
        ...line([d, h - d - r], [d, ys], 4),
      ]
      return resample(pts, step)
    }

    case 'scallop': {
      // Scalloped all round, like a die-cut tag. Scallop size is fitted per edge.
      const depth = Math.max(0, 5.5 - d * 0.25)
      const base = resample(roundRect(d + 6, d + 6, w - 2 * d - 12, h - 2 * d - 12, 10), 1.5)
      const total = lengthOf(base)
      const n = Math.round(total / 22)
      return resample(
        bulge(base, (s) => depth * Math.abs(Math.sin(Math.PI * n * s))),
        step,
      )
    }
  }
}

/** A gentle hand-torn wobble for deckled paper edges. */
export function deckle(pts: Pt[], seed = 1, amp = 1.1): Pt[] {
  const ph = [seed * 1.7, seed * 2.9, seed * 4.3]
  return bulge(pts, (s) => {
    const x = s * 900
    return amp * (0.55 * Math.sin(x * 0.9 + ph[0]) + 0.3 * Math.sin(x * 2.3 + ph[1]) + 0.15 * Math.sin(x * 5.1 + ph[2]))
  })
}

export function toPath(pts: Pt[]) {
  let s = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`
  for (let i = 1; i < pts.length; i++) s += `L${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)}`
  return s + 'Z'
}

/** Evenly spaced stations along an outline with their tangent angle, for printed motifs. */
export function stations(pts: Pt[], spacing: number) {
  const total = lengthOf(pts)
  const n = Math.max(1, Math.round(total / spacing))
  const gap = total / n
  const out: { x: number; y: number; a: number }[] = []
  let acc = 0
  let next = gap / 2
  for (let i = 1; i < pts.length && out.length < n; i++) {
    const [x0, y0] = pts[i - 1]
    const [x1, y1] = pts[i]
    const seg = Math.hypot(x1 - x0, y1 - y0)
    while (acc + seg >= next && out.length < n) {
      const t = (next - acc) / seg
      out.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, a: (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI })
      next += gap
    }
    acc += seg
  }
  return out
}
