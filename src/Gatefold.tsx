import gsap from 'gsap'
import { useLayoutEffect, useRef } from 'react'
import { startAmbient } from './ambient'
import { legacy, picture } from './legacy'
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
export function Gatefold({ open, instant, onReady, onOpen }: { open: boolean; instant: boolean; onReady: () => void; onOpen: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const tl = useRef<gsap.core.Timeline | null>(null)
  const finish = useRef(() => {})
  const ready = useRef(false)

  useLayoutEffect(() => {
    const el = root.current!
    let late = 0
    const q = gsap.utils.selector(el)
    // Each flap is one flat picture turning on its hinge. Past ninety degrees we show the lining instead:
    // no nested 3D, clipping or blending, which some phones draw wrongly or slowly.
    const flaps = q('.flap')
    const still = document.documentElement.classList
    const turn = () => flaps.forEach((f) => f.classList.toggle('is-turned', Math.abs(Number(gsap.getProperty(f, 'rotationY'))) > 90))
    const hinge = { transformPerspective: 1600, force3D: true }
    tl.current = gsap
      .timeline({
        paused: true,
        onUpdate: turn,
        // while the card turns, nothing else on the page moves: the whole phone works on the hinge
        onStart: () => still.add('is-turning'),
        onComplete: () => still.remove('is-turning'),
        onReverseComplete: () => still.remove('is-turning'),
      })
      .fromTo(q('.flap--l'), { rotationY: 0, ...hinge }, { rotationY: -166, duration: 1.9, ease: 'power2.inOut' }, 0.05)
      .fromTo(q('.flap--r'), { rotationY: 0, ...hinge }, { rotationY: 166, duration: 1.9, ease: 'power2.inOut' }, 0.3)
      .fromTo(q('.flap__shade'), { opacity: 0 }, { opacity: 0.22, duration: 0.95, ease: 'sine.in' }, 0.1)
      .to(q('.flap__shade'), { opacity: 0.05, duration: 0.95, ease: 'sine.out' }, 1.1)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) tl.current.timeScale(12)
    if (instant) {
      tl.current.progress(1)
      turn()
    }
    const calm = instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const pieces = q('.flap__paper, .flap__grow, .flap__seal')
    const whole = q('.flap__whole')
    const hint = q('.gate__hint span')
    // The pieces of the entrance hand over to one finished picture per flap, seal included. It has been
    // lying there invisibly, already decoded, so the change cannot blink; the pieces go a moment later.
    finish.current = () => {
      window.clearTimeout(late)
      gsap.killTweensOf([el, ...q('.flap__garden'), ...pieces, ...hint])
      gsap.set(whole, { opacity: 1 })
      gsap.set([el, ...hint], { clearProps: 'transform,opacity' })
      late = window.setTimeout(() => gsap.set(pieces, { display: 'none' }), 160)
      finish.current = () => {}
    }
    if (!calm) {
      gsap.set(q('.flap__garden'), { yPercent: -100 })
      gsap.set(q('.flap__grow'), { yPercent: 100 })
      gsap.set(q('.flap__seal'), { scale: 1.7, opacity: 0 })
      gsap.set(hint, { opacity: 0 })
    }
    let live = true
    // The card stays out of sight until every picture of its cover is decoded and can be painted at once.
    const imgs = q('.flap img') as unknown as HTMLImageElement[]
    const loaded = (img: HTMLImageElement) =>
      new Promise<void>((done) => {
        const then = () => (img.decode ? img.decode().then(done, () => done()) : done())
        if (img.complete && img.naturalWidth) then()
        else {
          img.addEventListener('load', then, { once: true })
          img.addEventListener('error', () => done(), { once: true })
        }
      })
    const begin = () => {
      if (!live || ready.current) return
      ready.current = true
      onReady()
      if (calm) return finish.current()
      // First sight: the garden grows up both sides, then the seal is pressed into the card
      // (a window sliding up while the picture inside slides down: only movement, so it is light on any phone)
      gsap.to(q('.flap__garden'), { yPercent: 0, duration: 1.8, delay: 0.35, ease: 'power2.inOut' })
      gsap.to(q('.flap__grow'), { yPercent: 0, duration: 1.8, delay: 0.35, ease: 'power2.inOut' })
      gsap.to(q('.flap__seal'), { scale: 1, opacity: 1, duration: 0.5, delay: 1.65, ease: 'power3.in' })
      gsap.fromTo(el, { scale: 1 }, { scale: 0.988, duration: 0.09, delay: 2.13, repeat: 1, yoyo: true })
      gsap.to(hint, { opacity: 1, duration: 0.8, delay: 2.25 })
      late = window.setTimeout(() => finish.current(), 3400)
    }
    void Promise.all(imgs.map(loaded)).then(begin)
    const giveUp = window.setTimeout(begin, 15000)
    return () => {
      live = false
      window.clearTimeout(giveUp)
      window.clearTimeout(late)
      tl.current?.kill()
    }
    // onReady is a state setter: it never changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [instant])

  useLayoutEffect(() => {
    if (open) tl.current?.play()
    else if (tl.current?.progress()) {
      document.documentElement.classList.add('is-turning')
      tl.current.reverse()
    }
  }, [open])

  const tap = () => {
    if (open || !ready.current) return
    finish.current()
    startAmbient()
    navigator.vibrate?.(12)
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) window.setTimeout(petals, 1500)
    onOpen()
  }

  const face = (name: string, s: string) => {
    const src = picture(`gate/${name}-${s}`)
    return { src, srcSet: legacy.png ? undefined : `${src.replace('.webp', '@2x.webp')} 2x, ${src} 3x`, alt: '', draggable: false }
  }

  return (
    <div ref={root} className={`gate${open ? ' is-open' : ''}`} onClick={tap}>
      {(['r', 'l'] as const).map((s) => (
        <div key={s} className={`flap flap--${s}`}>
          <img className="flap__front flap__paper" {...face('paper', s)} />
          <span className="flap__front flap__grow">
            <img className="flap__garden" {...face('garden', s)} />
          </span>
          <img className="flap__back" {...face('liner', s)} />
          <img className="flap__shade" {...face('shade', s)} />
          {s === 'l' && <img className="flap__front flap__seal" src={art('seal')} alt="" draggable={false} />}
          <img className={`flap__front flap__whole flap__whole--${s}`} {...face(s === 'l' ? 'sealed' : 'garden', s)} />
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
