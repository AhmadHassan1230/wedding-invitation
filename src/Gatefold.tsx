import gsap from 'gsap'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { startAmbient } from './ambient'
import { outline, toPath } from './geometry'
import { Illumination } from './Illumination'
import { art } from './pieces'

/** A few rose petals as the card opens (gul-pashi). */
function petals() {
  const layer = document.createElement('div')
  layer.className = 'petals'
  document.body.appendChild(layer)
  const { innerWidth: vw, innerHeight: vh } = window
  for (let i = 0; i < 12; i++) {
    const p = document.createElement('span')
    const s = 8 + Math.random() * 7
    p.style.cssText = `width:${s}px;height:${s * 1.25}px;--c:${['#d79aa2', '#e9bcc0', '#f3dcd6'][i % 3]}`
    layer.appendChild(p)
    const x = Math.random() * vw
    const t = { duration: gsap.utils.random(2.6, 4.2), delay: Math.random() }
    gsap.set(p, { x, y: -40, rotate: Math.random() * 360 })
    gsap.to(p, { y: vh + 60, ease: 'power1.in', ...t })
    gsap.to(p, { x: x + gsap.utils.random(-80, 80), rotate: '+=300', rotateX: 220, ease: 'sine.inOut', ...t })
  }
  window.setTimeout(() => layer.remove(), 5600)
}

/** One flap in card pixels: from the hinge to a softly curved free edge. */
function flapPath(w: number, h: number, side: 'l' | 'r') {
  const pts: string[] = []
  for (let i = 0; i <= 120; i++) {
    const t = i / 120
    const x = side === 'l' ? w / 2 + 5 + 5 * Math.cos(t * Math.PI * 12) : w / 2 - 4
    pts.push(`${x.toFixed(1)} ${(t * h).toFixed(1)}`)
  }
  const e = side === 'l' ? 0 : w
  return `path('M${e} 0L${pts.join('L')}L${e} ${h}Z')`
}

/**
 * The outside of the invitation. Two flaps hinged on the first card; the wax seal
 * is stuck to the left one and travels with it. `open` plays the hinge forwards or back,
 * so the card closes again when a guest scrolls all the way up.
 */
export function Gatefold({ open, instant, onOpen }: { open: boolean; instant: boolean; onOpen: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const tl = useRef<gsap.core.Timeline | null>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })

  useLayoutEffect(() => {
    const el = root.current!
    const ro = new ResizeObserver(() => setSize({ w: el.offsetWidth, h: el.offsetHeight }))
    ro.observe(el)
    const q = gsap.utils.selector(el)
    tl.current = gsap
      .timeline({ paused: true })
      .fromTo(q('.flap--l'), { rotateY: 0 }, { rotateY: -166, duration: 1.9, ease: 'power2.inOut' }, 0.05)
      .fromTo(q('.flap--r'), { rotateY: 0 }, { rotateY: 166, duration: 1.9, ease: 'power2.inOut' }, 0.3)
      .fromTo(q('.flap__shade'), { opacity: 0 }, { opacity: 0.22, duration: 0.95, ease: 'sine.in' }, 0.1)
      .to(q('.flap__shade'), { opacity: 0.05, duration: 0.95, ease: 'sine.out' }, 1.1)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) tl.current.timeScale(12)
    if (instant) tl.current.progress(1)
    else if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // First sight: the garden grows up both sides, then the seal is pressed into the card
      gsap.fromTo(q('.flap__garden'), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 2.3, delay: 0.25, ease: 'power2.inOut' })
      gsap.fromTo(q('.flap__seal'), { scale: 1.7, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.55, delay: 1.9, ease: 'power3.in' })
      gsap.fromTo(el, { scale: 1 }, { scale: 0.988, duration: 0.09, delay: 2.43, repeat: 1, yoyo: true })
      gsap.fromTo(q('.gate__hint span'), { opacity: 0 }, { opacity: 1, duration: 0.8, delay: 2.7 })
    }
    return () => {
      ro.disconnect()
      tl.current?.kill()
    }
  }, [instant])

  useLayoutEffect(() => {
    if (open) tl.current?.play()
    else if (tl.current?.progress()) tl.current.reverse()
  }, [open])

  const tap = () => {
    if (open) return
    startAmbient()
    navigator.vibrate?.(12)
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) window.setTimeout(petals, 500)
    onOpen()
  }

  const { w, h } = size
  const card = useMemo(() => (w ? `path('${toPath(outline('arch', w, h, 0, 2.5))}')` : undefined), [w, h])

  // a second gold rule either side of the painted margin
  const rules = useMemo(() => (w ? [3.6, 37, 40.5].map((d) => toPath(outline('arch', w, h, d, 2.5))) : []), [w, h])

  return (
    <div ref={root} className={`gate${open ? ' is-open' : ''}`} onClick={tap}>
      {(['r', 'l'] as const).map((s) => (
        <div key={s} className={`flap flap--${s}`}>
          <div className="flap__face">
            <div className="flap__cut" style={{ clipPath: card }}>
              <div className="flap__edge" style={{ clipPath: w ? flapPath(w, h, s) : undefined }}>
                <span className="flap__emboss" style={{ clipPath: w ? `path('${toPath(outline('arch', w, h, 41, 2.5))}')` : undefined }} />
                <img className="flap__garden" src={art('outside')} alt="" draggable={false} />
                {w > 0 && <Illumination src={`${import.meta.env.BASE_URL}art/border-sage.webp`} shape="arch" w={w} h={h} inset={6.5} band={28} />}
                <svg className="flap__rules" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
                  {rules.map((d, i) => (
                    <path key={i} d={d} strokeWidth={[0.9, 1.3, 0.6][i]} />
                  ))}
                </svg>
                <span className="flap__shade" />
              </div>
            </div>
          </div>
          <div className="flap__face flap__face--back">
            <div className="flap__mirror">
              <div className="flap__cut" style={{ clipPath: card }}>
                <div className="flap__edge flap__liner" style={{ clipPath: w ? flapPath(w, h, s) : undefined }}>
                  <span className="flap__shade" />
                </div>
              </div>
            </div>
          </div>
          {s === 'l' && <img className="flap__seal" src={art('seal')} alt="" draggable={false} />}
        </div>
      ))}
      {!open && <button className="gate__hit" type="button" onClick={tap} aria-label="Open the invitation" />}
      <p className="gate__hint">
        <span>
          Tap the seal
          <br />
          to open
        </span>
      </p>
    </div>
  )
}
