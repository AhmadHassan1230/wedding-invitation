import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { baraat, closing, intro, moments, palette, shendi, walima, walimaDay } from './content'
import { Bearers, Bough, Toran } from './Garlands'
import { Gatefold } from './Gatefold'
import { Card, Defs } from './ornaments'
import { art, Bismillah, Countdown, EventText, Fan, LaceRsvp, Postcard, Rule, TagRsvp } from './pieces'
import { StaticCard } from './StaticCards'
import { version } from './version'

gsap.registerPlugin(ScrollTrigger)

/** Something laid onto the cloth by hand: slides in from `x`, settles at its tilt. */
function Laid({ className, x = 0, turn = 0, children }: { className: string; x?: number; turn?: number; children: ReactNode }) {
  return (
    <div className={`laid ${className}`}>
      <div className="laid__move" data-x={x} data-turn={turn}>
        {children}
      </div>
    </div>
  )
}

const hasShendi = version !== 'walima'
const hasWalima = version !== 'nikkah-shendi'

/** The last page, the same for every guest. */
function Closing() {
  return (
    <Laid className="last" x={0} turn={0}>
      <Card shape="cusped" stock="ivory" border="gilt" band="rose" className="last__card" label="Closing message">
        <img className="last__boota" src={art('carnation-boota')} alt="" />
        <p>
          {closing[0].map((l) => (
            <span key={l}>{l} </span>
          ))}
        </p>
        <Rule />
        <p>
          {closing[1].map((l) => (
            <span key={l}>{l} </span>
          ))}
        </p>
        <img className="last__mark" src={art('emboss-dw')} alt="D W" />
      </Card>
    </Laid>
  )
}

export default function App() {
  const params = new URLSearchParams(window.location.search)
  const card = params.get('card')
  return card ? <StaticCard which={card} /> : <Invitation start={params.has('open')} />
}

function Invitation({ start }: { start: boolean }) {
  const [open, setOpen] = useState(start)
  const [ready, setReady] = useState(false)
  const dressed = useRef(false)
  const main = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('is-sealed', !open)
  }, [open])

  // Pictures are decoded in quiet moments before they are needed, so none is unpacked mid-scroll
  useEffect(() => {
    let live = true
    const id = window.setTimeout(async () => {
      for (const img of main.current?.querySelectorAll('img') ?? []) {
        if (!live) return
        await img.decode?.().catch(() => {})
        await new Promise((r) => window.setTimeout(r, 30))
      }
    }, 1200)
    return () => {
      live = false
      window.clearTimeout(id)
    }
  }, [])

  // "There is more below": once the card has opened, the whole page breathes upward so the garlands
  // peep out from under it, then settles. It stops for good at the guest's first touch or scroll.
  useEffect(() => {
    if (!open || start || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const pos = { y: 0 }
    let mine = 0
    const lift = Math.min(96, window.innerHeight * 0.115)
    const go = () => {
      mine = pos.y
      window.scrollTo(0, pos.y)
    }
    const tl = gsap
      .timeline({ delay: 4.6, repeat: 2, repeatDelay: 4.2, onUpdate: go })
      .to(pos, { y: lift, duration: 1.25, ease: 'sine.inOut' })
      .to(pos, { y: lift * 0.82, duration: 0.5, ease: 'sine.inOut' })
      .to(pos, { y: 0, duration: 1.35, ease: 'sine.inOut' })
    const stop = () => tl.kill()
    const drift = () => Math.abs(window.scrollY - mine) > 14 && stop()
    const on = ['touchstart', 'wheel', 'keydown', 'pointerdown'] as const
    on.forEach((e) => window.addEventListener(e, stop, { passive: true }))
    window.addEventListener('scroll', drift, { passive: true })
    return () => {
      stop()
      on.forEach((e) => window.removeEventListener(e, stop))
      window.removeEventListener('scroll', drift)
    }
  }, [open, start])

  // Safety net: if a phone still can't keep up, ornament motion rests and the cards stay smooth
  useEffect(() => {
    let raf = 0
    let last = 0
    let slow = 0
    let seen = 0
    const tick = (t: number) => {
      const d = t - last
      last = t
      if (d < 400) {
        seen++
        if (d > 45) slow++
      }
      if (seen >= 90) {
        if (slow > 24) {
          document.documentElement.classList.add('is-lite')
          return
        }
        seen = slow = 0
      }
      raf = requestAnimationFrame(tick)
    }
    const id = window.setTimeout(() => (raf = requestAnimationFrame(tick)), 1500)
    return () => {
      window.clearTimeout(id)
      cancelAnimationFrame(raf)
    }
  }, [])

  // Scrolling all the way back up folds the card closed again
  useEffect(() => {
    if (!open) return
    let away = false
    const on = () => {
      if (window.scrollY > window.innerHeight * 0.5) away = true
      else if (away && window.scrollY <= 2) setOpen(false)
    }
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [open])

  // The first card composes itself behind the opening flaps
  useLayoutEffect(() => {
    // on arrival the inside is simply blank: nothing may fade out where a guest could see it
    const now = !dressed.current && !open
    dressed.current = true
    // The carnation grows out of the paper as the flaps open
    gsap.to('.front__boota', { clipPath: open ? 'inset(0% 0% 0% 0%)' : 'inset(100% 0% 0% 0%)', duration: now ? 0 : open ? 1.9 : 0.3, delay: now ? 0 : open ? 1.5 : 0.6, ease: 'power2.inOut', overwrite: true })
    gsap.to('.front__card .card__content > *:not(.front__boota):not(.front__down)', { autoAlpha: open ? 1 : 0, y: open ? 0 : 14, duration: now ? 0 : open ? 0.9 : 0.4, delay: now ? 0 : open ? 0.8 : 0.5, stagger: open ? 0.14 : 0, ease: 'power2.out', overwrite: true })
  }, [open])

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.laid__move').forEach((el) =>
        gsap.from(el, {
          x: () => (Number(el.dataset.x) * window.innerWidth) / 100,
          y: 90,
          rotation: Number(el.dataset.turn),
          // the big cards only slide and turn; scaling them would redraw them every frame
          scale: el.parentElement!.classList.contains('big') || el.parentElement!.classList.contains('last') ? 1 : 1.07,
          autoAlpha: 0,
          duration: 1.35,
          ease: 'back.out(1.15)',
          scrollTrigger: { trigger: el.parentElement, start: 'top 90%', toggleActions: 'play none none reverse' },
        }),
      )
      // Paintings stand up from the paper like a pop-up book
      gsap.utils.toArray<HTMLElement>('.hero, .ev__art').forEach((el) =>
        gsap.fromTo(
          el,
          { rotateX: -78, transformPerspective: 900, transformOrigin: '50% 100%', autoAlpha: 0.2 },
          { rotateX: 0, autoAlpha: 1, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 98%', end: 'top 52%', scrub: 0.5 } },
        ),
      )
      // The date is pressed into the paper
      gsap.utils.toArray<HTMLElement>('.ev__day').forEach((el) =>
        gsap.fromTo(el, { scale: 1.5, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, ease: 'power3.in', scrollTrigger: { trigger: el, start: 'top 96%', end: 'top 64%', scrub: 0.4 } }),
      )
      // A gold thread runs from the Nikkah to lunch to the Rukhsati
      if (hasShendi)
        gsap.fromTo('.moments__reveal', { scaleX: 0 }, { scaleX: 1, ease: 'none', transformOrigin: '0 50%', scrollTrigger: { trigger: '.moments', start: 'top 80%', end: 'bottom 60%', scrub: 0.4 } })
      // The colour deck fans open
      gsap.utils.toArray<HTMLElement>('.fan__strip').forEach((el) => {
        const a = Number(el.dataset.angle)
        gsap.fromTo(el, { rotation: a > 90 ? 180 : 0 }, { rotation: a, ease: 'power1.inOut', scrollTrigger: { trigger: '.fan', start: 'top 82%', end: 'top 26%', scrub: 0.5 } })
      })

      // Two parrots carry a garland in, and settle above the palette
      if (hasShendi)
        gsap.fromTo(
        '.bearers__in',
        { y: -110, scale: 0.86, rotation: -5, autoAlpha: 0 },
        { y: 0, scale: 1, rotation: 0, autoAlpha: 1, ease: 'power1.out', scrollTrigger: { trigger: '.bearers', start: 'top 100%', end: 'top 38%', scrub: 0.8 } },
      )
      gsap.fromTo(
        '.parrots__pair',
        { x: () => -window.innerWidth * 0.75, y: 90, rotation: 8 },
        { x: () => window.innerWidth * 0.5, y: -70, rotation: -8, ease: 'none', scrollTrigger: { trigger: '.parrots', start: 'top 95%', end: 'bottom 5%', scrub: 0.8 } },
      )
    }, main)
    return () => ctx.revert()
  }, [])

  return (
    <main ref={main} className={`suite${ready ? '' : ' is-waiting'}`}>
      <Defs />
      <div className="ground ground--rose" />
      <div className="ground ground--rose-end" />

      {/* The couple, folded inside the gatefold */}
      <section className="front" aria-label="Invitation">
        <Toran className="toran--top" />
        <div className="front__pin">
          <div className="front__stage">
            <Card shape="arch" stock="ivory" border="gilt" band="rose" className="front__card">
              <Bismillah />
              <p className={`front__line${version === 'both' ? '' : ' front__line--one'}`}>{intro.line}</p>
              <h1 className="front__names">
                <span>{intro.bride}</span>
                <i>&amp;</i>
                <span>{intro.groom}</span>
              </h1>
              <p className="front__dates">
                {intro.dates}
                <span>{intro.places}</span>
              </p>
              <img className="front__boota" src={art('carnation-boota')} alt="" />
              {/* a whisper of "scroll down" on either side of the flower */}
              <span className={`front__down${open ? ' is-on' : ''}`} aria-hidden="true">
                {[0, 1].map((i) => (
                  <svg key={i} viewBox="0 0 16 30">
                    <path d="M8 1V27M2.5 21.5L8 28 13.5 21.5" />
                  </svg>
                ))}
              </span>
            </Card>
            <Gatefold open={open} instant={start} onReady={() => setReady(true)} onOpen={() => setOpen(true)} />
          </div>
        </div>
      </section>

      {/* Nikkah & Shendi */}
      {hasShendi && (
        <section className="scene scene--shendi">
          <div className="ground ground--wash" />
          <Toran className="toran--under" />
          <Laid className="big big--shendi" x={-22} turn={-9}>
            <Card shape="cusped" stock="ivory" border="gilt" band="sage" className="ev">
              <EventText ev={shendi} />
            </Card>
          </Laid>
          <Laid className="side side--count" x={80} turn={22}>
            <Countdown ev={shendi} />
          </Laid>
          <img className="hero hero--shendi" src={art('shendi-still-life')} alt="" />

          <ol className="moments" aria-label="Order of the day">
            <svg className="moments__thread" viewBox="0 0 390 170" preserveAspectRatio="none" aria-hidden="true">
              <clipPath id="thread">
                <rect className="moments__reveal" width="390" height="170" />
              </clipPath>
              <path clipPath="url(#thread)" d="M-6 40C40 8 100 50 140 92S196 150 226 120 262 20 312 42 372 92 398 70" fill="none" stroke="#b4935a" strokeWidth="1.6" strokeDasharray="1 5" strokeLinecap="round" />
            </svg>
            {moments.map((m, i) => (
              <li key={m.id}>
                <Laid className={`moment moment--${m.id}`} x={[-40, 0, 40][i]} turn={[-24, 14, 22][i]}>
                  <img src={art(`moment-${m.id}`)} alt="" />
                  <span>{m.title}</span>
                  <small>{m.time}</small>
                </Laid>
              </li>
            ))}
          </ol>

          <Bearers />
          <section className="colours" aria-label="A palette to celebrate">
            <h3>A palette to celebrate</h3>
            <Fan ladies={palette.ladies} gentlemen={palette.gentlemen} />
            <p>{palette.gentlemenNote}</p>
          </section>

          <div className="pile">
            <Laid className="pile__a" x={-60} turn={-22}>
              <Postcard ev={shendi} painting="venue-stage" wide alt="Faint watercolour of the garden stage at The Rock Musicarium" extra={baraat} />
            </Laid>
            <Laid className="pile__b" x={60} turn={24}>
              <LaceRsvp ev={shendi} />
            </Laid>
          </div>
        </section>
      )}

      <div className={`parrots${hasShendi ? '' : ' parrots--first'}`} aria-hidden="true">
        {!hasShendi && <Toran className="toran--under" />}
        <img className="parrots__pair" src={art('parrots-flight')} alt="" />
      </div>

      {/* Walima */}
      {hasWalima && (
        <section className="scene scene--walima">
          <div className="ground ground--sage" />
          <div className="boughs">
            <Bough side="l" />
            <Bough side="r" />
          </div>
          <Laid className="big big--walima" x={22} turn={9}>
            <Card shape="cusped" stock="sage" border="gilt" band="ivory" className="ev ev--walima">
              <EventText ev={walima} art="walima-pavilion" />
            </Card>
          </Laid>

          <div className="pile pile--walima">
            <Laid className="pile__a" x={60} turn={20}>
              <Postcard ev={walima} painting="venue-naturals" alt="Watercolour of the garden amphitheatre at Naturals, Faisalabad" extra={`${walimaDay[1].title} ${walimaDay[1].time}`} />
            </Laid>
            <Laid className="pile__b" x={-60} turn={-22}>
              <TagRsvp ev={walima} />
            </Laid>
          </div>

          <Closing />
        </section>
      )}

      {!hasWalima && (
        <section className="scene scene--closing">
          <Closing />
        </section>
      )}
    </main>
  )
}
