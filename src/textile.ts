// Generated surfaces: the block-printed cloth the suite lies on, the gold flecks of
// zar-afshan paper, and pinked fabric edges. Built once at start-up as SVG data URIs.

const enc = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg.replace(/\s+/g, ' '))}")`

/* A tiny seeded random so the textile and flecks look identical on every load. */
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** A Mughal carnation buti (sprig), ~30 units tall, centred on its stem base at (0,0). */
export function carnationButi(head: string, leaf: string, accent: string) {
  // Fan of serrated petals: alternate radii around an arc above the calyx
  const pts: string[] = []
  const cx = 0
  const cy = -17
  for (let i = 0; i <= 14; i++) {
    const a = ((-168 + (156 * i) / 14) * Math.PI) / 180
    const r = i % 2 ? 6.2 : 8.4
    pts.push(`${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * r).toFixed(2)}`)
  }
  const inner: string[] = []
  for (let i = 0; i <= 10; i++) {
    const a = ((-160 + (140 * i) / 10) * Math.PI) / 180
    const r = i % 2 ? 3.4 : 5
    inner.push(`${(cx + Math.cos(a) * r).toFixed(2)},${(cy + 0.5 + Math.sin(a) * r).toFixed(2)}`)
  }
  return `
    <g>
      <path d="M0 0 C0.6 -5 -0.6 -9 0 -13" stroke="${leaf}" stroke-width="1.1" fill="none"/>
      <path d="M0 -3 C-3 -5 -7 -6 -10 -10 C-6 -9 -3 -8 0 -5 Z" fill="${leaf}"/>
      <path d="M0 -4 C3 -6 7 -7 10 -11 C6 -10 3 -9 0 -6 Z" fill="${leaf}"/>
      <path d="M-2.4 -12.6 L2.4 -12.6 L3.2 -16.4 L-3.2 -16.4 Z" fill="${leaf}"/>
      <polygon points="${pts.join(' ')} ${(cx + 2).toFixed(2)},${cy + 1} ${(cx - 2).toFixed(2)},${cy + 1}" fill="${head}"/>
      <polygon points="${inner.join(' ')}" fill="${accent}" opacity=".55"/>
    </g>`
}

/** Blush Sanganeri cloth: an ogee jaal (lattice) with a carnation buti in every cell. */
export function jaalTile({
  ground = '#ead8d1',
  line = '#c99ea0',
  head = '#c98891',
  leaf = '#9ba78e',
  accent = '#f1dcd7',
  w = 72,
  h = 104,
} = {}) {
  const buti = (x: number, y: number, s = 0.78) =>
    `<g transform="translate(${x} ${y + 12}) scale(${s})">${carnationButi(head, leaf, accent)}</g>`
  const ogee = (x0: number) => `
    M${x0} 0 C${x0} ${h * 0.3} ${x0 + w / 2} ${h * 0.2} ${x0 + w / 2} ${h / 2}
    C${x0 + w / 2} ${h * 0.8} ${x0} ${h * 0.7} ${x0} ${h}`
  const ogeeR = (x0: number) => `
    M${x0} 0 C${x0} ${h * 0.3} ${x0 - w / 2} ${h * 0.2} ${x0 - w / 2} ${h / 2}
    C${x0 - w / 2} ${h * 0.8} ${x0} ${h * 0.7} ${x0} ${h}`
  return enc(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      <defs>
        <filter id="p" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="4" result="n"/>
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -1.5 1.85" result="m"/>
          <feComposite in="SourceGraphic" in2="m" operator="in"/>
        </filter>
      </defs>
      <rect width="${w}" height="${h}" fill="${ground}"/>
      <g filter="url(#p)">
        <g fill="none" stroke="${line}" stroke-width="1.1" opacity=".75">
          <path d="${ogee(0)}"/><path d="${ogeeR(w)}"/>
        </g>
        <g fill="none" stroke="${line}" stroke-width=".9" stroke-dasharray=".1 3.2" stroke-linecap="round" opacity=".7">
          <path d="${ogee(4)}"/><path d="${ogeeR(w - 4)}"/>
        </g>
        <g opacity=".9">
          ${buti(w / 2, -h / 2 + 8)}${buti(w / 2, h / 2 + 8)}${buti(0, 8)}${buti(w, 8)}${buti(0, h + 8)}${buti(w, h + 8)}
        </g>
      </g>
    </svg>`)
}

/** Zar-afshan: irregular gold leaf flecks sieved onto paper (used as a mask). */
export function fleckTile(seed = 7, size = 260, count = 70) {
  const r = rng(seed)
  let shapes = ''
  for (let i = 0; i < count; i++) {
    const x = r() * size
    const y = r() * size
    const s = 0.5 + r() * r() * 2.6
    const n = 3 + Math.floor(r() * 3)
    const pts: string[] = []
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + r() * 0.9
      const rr = s * (0.5 + r() * 0.7)
      pts.push(`${(x + Math.cos(a) * rr).toFixed(2)},${(y + Math.sin(a) * rr).toFixed(2)}`)
    }
    shapes += `<polygon points="${pts.join(' ')}" opacity="${(0.55 + r() * 0.45).toFixed(2)}"/>`
  }
  return enc(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><g fill="#000">${shapes}</g></svg>`)
}

/** Install the generated surfaces as CSS custom properties. */
export function installSurfaces() {
  const root = document.documentElement.style
  root.setProperty('--jaal', jaalTile())
  root.setProperty(
    '--jaal-sage',
    jaalTile({ ground: '#dfe3d3', line: '#a9b39b', head: '#cf9aa0', leaf: '#8e9b82', accent: '#e9eee0' }),
  )
  root.setProperty('--flecks', fleckTile(7))
  root.setProperty('--flecks-b', fleckTile(31, 330, 50))
}
