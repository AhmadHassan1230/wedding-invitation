import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { art } from './pieces'

/**
 * Garlands strung from the same painted jasmine. Straight strings are the painting itself;
 * swags are that string laid along a hanging curve. Every piece is its own element, with its
 * own pace, so nothing moves as a block. All measures are in the page unit `--u`.
 */
const u = (n: number) => `calc(${n.toFixed(2)} * var(--u))`

/** A repeatable scatter, so neighbours never keep time with each other. */
const pace = (seed: number): CSSProperties => {
  const r = (k: number) => ((Math.sin(seed * 12.9 + k * 78.2) * 43758.5) % 1 + 1) % 1
  return { animationDuration: `${(4.6 + r(1) * 3.8).toFixed(2)}s`, animationDelay: `${(-r(2) * 8).toFixed(2)}s`, '--sway': `${(1.1 + r(3) * 1.5).toFixed(2)}deg` } as CSSProperties
}

let rope: Promise<HTMLImageElement> | undefined
const loadRope = () =>
  (rope ??= new Promise((res, rej) => {
    const i = new Image()
    i.onload = () => res(i)
    i.onerror = rej
    i.src = art('jasmine-rope')
  }))

const BAND = 13

/** A string of jasmine hanging in a curve between two points. */
export function Swag({ from, to, sag, seed, children }: { from: [number, number]; to: [number, number]; sag: number; seed: number; children?: ReactNode }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const top = Math.min(from[1], to[1]) - BAND
  const left = from[0] - BAND
  const w = to[0] - from[0] + BAND * 2
  // the curve, and its lowest point
  const at = (t: number): [number, number] => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + sag * 4 * t * (1 - t)]
  const low = Math.min(1, Math.max(0, 0.5 + (to[1] - from[1]) / (8 * sag)))
  const h = at(low)[1] - top + BAND

  useEffect(() => {
    let live = true
    void loadRope().then((img) => {
      const cv = ref.current
      if (!live || !cv) return
      const K = 3
      cv.width = Math.ceil(w * K)
      cv.height = Math.ceil(h * K)
      const c = cv.getContext('2d')!
      c.scale(K, K)
      const scale = img.height / BAND
      const N = 200
      let run = ((seed * 37) % 90) + 2
      let last = at(0)
      for (let i = 1; i <= N; i++) {
        const p = at(i / N)
        const d = Math.hypot(p[0] - last[0], p[1] - last[1])
        const sx = (run * scale) % (img.width - 14)
        c.save()
        c.translate(last[0] - left, last[1] - top)
        c.rotate(Math.atan2(p[1] - last[1], p[0] - last[0]))
        c.drawImage(img, sx, 0, (d + 0.35) * scale, img.height, 0, -BAND / 2, d + 0.35, BAND)
        c.restore()
        run += d
        last = p
      }
      // its own soft shadow, painted in once
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.globalCompositeOperation = 'destination-over'
      c.shadowColor = 'rgba(96,72,48,.32)'
      c.shadowBlur = 7
      c.shadowOffsetY = 5
      c.drawImage(cv, 0, 0)
    })
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h, seed])

  const mid = at(low)
  return (
    <span className="swag" style={{ left: u(left), top: u(top), width: u(w), height: u(h), ...pace(seed) }}>
      <span className="swag__in">
        <canvas ref={ref} />
        {children && (
          <span className="swag__hook" style={{ left: u(mid[0] - left), top: u(mid[1] - top) }}>
            {children}
          </span>
        )}
      </span>
    </span>
  )
}

/** A straight string ending in a lotus bud. */
export function Strand({ x, y, len, n = 3, seed }: { x: number; y: number; len: number; n?: number; seed: number }) {
  return (
    <span className="strand" style={{ left: u(x - 9.5), top: u(y), width: u(19), height: u(len), ...pace(seed) }}>
      <img src={art(`garland-${n}`)} alt="" />
    </span>
  )
}

/** Something small that hangs: a brass bell or a filigree lantern. */
export function Charm({ kind, w, seed }: { kind: 'bell' | 'lantern'; w: number; seed: number }) {
  return (
    <span className="charm" style={{ width: u(w), left: u(-w / 2), ...pace(seed) }}>
      <img src={art(`charm-${kind}`)} alt="" />
    </span>
  )
}

/** Garlands sway only while they are on the screen. */
function useLive() {
  const ref = useRef<HTMLDivElement>(null)
  const [live, setLive] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { rootMargin: '80px' })
    io.observe(ref.current!)
    return () => io.disconnect()
  }, [])
  return [ref, live ? ' is-live' : ''] as const
}

export function Roses({ x, y, w = 36, flip = false }: { x: number; y: number; w?: number; flip?: boolean }) {
  return <img className="roses" src={art('rose-cluster')} alt="" style={{ left: u(x - w / 2), top: u(y - w / 2), width: u(w), transform: flip ? 'scaleX(-1)' : undefined }} />
}

/** The full composition, 330 units wide, hung from the edge above it. */
export function Toran({ className }: { className: string }) {
  const [ref, live] = useLive()
  return (
    <div ref={ref} className={`toran ${className}${live}`} aria-hidden="true">
      <Strand x={14} y={2} len={168} seed={1} />
      <Strand x={316} y={2} len={176} n={5} seed={2} />
      <Strand x={56} y={26} len={92} n={1} seed={3} />
      <Strand x={274} y={26} len={86} n={5} seed={4} />
      <Strand x={126} y={2} len={58} n={1} seed={5} />
      <Strand x={204} y={2} len={64} seed={6} />
      <Swag from={[14, 4]} to={[56, 26]} sag={12} seed={7} />
      <Swag from={[274, 26]} to={[316, 4]} sag={12} seed={8} />
      <Swag from={[126, 2]} to={[204, 2]} sag={24} seed={9} />
      <Swag from={[56, 26]} to={[126, 2]} sag={34} seed={10} />
      <Swag from={[204, 2]} to={[274, 26]} sag={34} seed={11} />
      <Swag from={[56, 26]} to={[126, 2]} sag={55} seed={12}>
        <Charm kind="bell" w={18} seed={13} />
      </Swag>
      <Swag from={[204, 2]} to={[274, 26]} sag={55} seed={14}>
        <Charm kind="lantern" w={17} seed={15} />
      </Swag>
      <Roses x={14} y={4} w={40} />
      <Roses x={316} y={4} w={40} flip />
      <Roses x={56} y={26} w={33} flip />
      <Roses x={274} y={26} w={33} />
      <Roses x={126} y={2} w={33} />
      <Roses x={204} y={2} w={33} flip />
    </div>
  )
}

/** One flowering bough reaching in from the edge of the screen, with jasmine tied along it. */
export function Bough({ side }: { side: 'l' | 'r' }) {
  const s = side === 'l' ? 0 : 40
  const [ref, live] = useLive()
  return (
    <div ref={ref} className={`bough bough--${side}${live}`} aria-hidden="true">
      <Strand x={18} y={36} len={108} seed={s + 21} />
      <Strand x={37} y={29} len={72} n={1} seed={s + 22} />
      <Swag from={[48, 24]} to={[96, 34]} sag={26} seed={s + 23} />
      <Swag from={[48, 24]} to={[96, 34]} sag={44} seed={s + 24}>
        <Charm kind={side === 'l' ? 'lantern' : 'bell'} w={16} seed={s + 25} />
      </Swag>
      <Strand x={100} y={34} len={118} n={5} seed={s + 26} />
      <Strand x={117} y={37} len={78} seed={s + 27} />
      <Strand x={134} y={41} len={48} n={1} seed={s + 28} />
      <img className="bough__branch" src={art('bare-branch')} alt="" />
    </div>
  )
}

/** Two parrots bringing a garland between them. */
export function Bearers() {
  const [ref, live] = useLive()
  return (
    <div ref={ref} className={`bearers${live}`} aria-hidden="true">
      <div className="bearers__in">
        <Strand x={168} y={122} len={50} n={1} seed={61} />
        <Strand x={202} y={122} len={50} n={5} seed={62} />
        <Swag from={[129, 62]} to={[241, 62]} sag={46} seed={63} />
        <Swag from={[129, 62]} to={[241, 62]} sag={64} seed={64}>
          <Charm kind="bell" w={19} seed={65} />
        </Swag>
        <Roses x={185} y={121} w={42} />
        <img className="bearer bearer--l" src={art('parrot')} alt="" />
        <img className="bearer bearer--r" src={art('parrot')} alt="" />
      </div>
    </div>
  )
}
