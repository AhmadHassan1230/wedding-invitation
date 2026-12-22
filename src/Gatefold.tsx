import gsap from 'gsap'
import { useLayoutEffect, useRef } from 'react'
import { startAmbient } from './ambient'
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

/**
 * The outside of the invitation. Two flaps hinged on the first card; the wax seal
 * is stuck to the left one and travels with it. `open` plays the hinge forwards or back,
 * so the card closes again when a guest scrolls all the way up.
 */
export function Gatefold({ open, instant, onOpen }: { open: boolean; instant: boolean; onOpen: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const tl = useRef<gsap.core.Timeline | null>(null)

  useLayoutEffect(() => {
    const el = root.current!
    const q = gsap.utils.selector(el)
    // Each flap is one flat picture turning on its hinge. Past ninety degrees we show the lining instead:
    // no nested 3D, clipping or blending, which some phones draw wrongly or slowly.
    const flaps = q('.flap')
    const turn = () => flaps.forEach((f) => f.classList.toggle('is-turned', Math.abs(Number(gsap.getProperty(f, 'rotationY'))) > 90))
    const hinge = { transformPerspective: 1600, force3D: true }
    tl.current = gsap
      .timeline({ paused: true, onUpdate: turn })
      .fromTo(q('.flap--l'), { rotationY: 0, ...hinge }, { rotationY: -166, duration: 1.9, ease: 'power2.inOut' }, 0.05)
      .fromTo(q('.flap--r'), { rotationY: 0, ...hinge }, { rotationY: 166, duration: 1.9, ease: 'power2.inOut' }, 0.3)
      .fromTo(q('.flap__shade'), { opacity: 0 }, { opacity: 0.22, duration: 0.95, ease: 'sine.in' }, 0.1)
      .to(q('.flap__shade'), { opacity: 0.05, duration: 0.95, ease: 'sine.out' }, 1.1)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) tl.current.timeScale(12)
    if (instant) {
      tl.current.progress(1)
      turn()
    } else if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // First sight: the garden grows up both sides, then the seal is pressed into the card
      gsap.fromTo(q('.flap__garden'), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.8, delay: 0.15, ease: 'power2.inOut' })
      gsap.fromTo(q('.flap__seal'), { scale: 1.7, xPercent: -50, yPercent: -50, opacity: 0 }, { scale: 1, xPercent: -50, yPercent: -50, opacity: 1, duration: 0.5, delay: 1.45, ease: 'power3.in' })
      gsap.fromTo(el, { scale: 1 }, { scale: 0.988, duration: 0.09, delay: 1.93, repeat: 1, yoyo: true })
      gsap.fromTo(q('.gate__hint span'), { opacity: 0 }, { opacity: 1, duration: 0.8, delay: 2.05 })
    }
    return () => {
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

  const face = (name: string, s: string) => `${import.meta.env.BASE_URL}gate/${name}-${s}.webp`

  return (
    <div ref={root} className={`gate${open ? ' is-open' : ''}`} onClick={tap}>
      {(['r', 'l'] as const).map((s) => (
        <div key={s} className={`flap flap--${s}`}>
          <img className="flap__front" src={face('paper', s)} alt="" draggable={false} />
          <img className="flap__front flap__garden" src={face('garden', s)} alt="" draggable={false} />
          <img className="flap__back" src={face('liner', s)} alt="" draggable={false} />
          <img className="flap__shade" src={face('shade', s)} alt="" draggable={false} />
          {s === 'l' && <img className="flap__front flap__seal" src={art('seal')} alt="" draggable={false} />}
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
