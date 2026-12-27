import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { WeddingEvent } from './content'
import { deckle, outline, toPath } from './geometry'
import { cutTo, picture } from './legacy'
import { Card } from './ornaments'

export const art = (name: string) => picture(`art/${name}`)

export const Monogram = () => <span className="mono" role="img" aria-label="D W" />

export const Bismillah = () => (
  <span className="bismillah" role="img" lang="ar" aria-label="بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ — In the name of Allah, the Most Gracious, the Most Merciful" />
)

/** Gold rule with a pair of facing paisleys. */
export function Rule() {
  const buta = (
    <svg viewBox="0 0 40 29">
      <path d="M6 20C2 13 6 4 15 4 25 4 30 12 37 6 35 16 28 26 16 26 11 26 8 24 6 20Z" fill="none" stroke="#b4935a" strokeWidth="1.5" />
      <path d="M11 19C9 14 12 9 17 9 23 9 25 14 31 12 28 19 23 22 17 22 14 22 12 21 11 19Z" fill="#c08791" />
    </svg>
  )
  return (
    <span className="rule" aria-hidden="true">
      <i />
      {buta}
      {buta}
      <i />
    </span>
  )
}

/** A small hand-cut slip of paper. */
export function Slip({ className = '', children, label }: { className?: string; children: ReactNode; label?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [clip, setClip] = useState<CSSProperties>()
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const cut = () => {
      const { offsetWidth: w, offsetHeight: h } = el
      if (w > 40) setClip(cutTo(toPath(deckle(outline('rect', w, h, 1.4, 2.5), w * 0.013, 0.9)), w, h))
    }
    cut()
    const ro = new ResizeObserver(cut)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <section className={`slip ${className}`} aria-label={label}>
      <div ref={ref} className="slip__sheet" style={clip}>
        {children}
      </div>
    </section>
  )
}

/**
 * The invitation proper, worded as Pakistani cards are: the card reads as one sentence
 * from the hosts down to the couple, then the day, the hour and the place.
 */
export function EventText({ ev, art: painting }: { ev: WeddingEvent; art?: string }) {
  return (
    <>
      {painting && <img className="ev__art" src={art(painting)} alt="" />}
      <p className="ev__hosts">
        {ev.hosts.map((h) => (
          <span key={h}>{h}</span>
        ))}
      </p>
      <p className="ev__line">
        request the pleasure of
        <br />
        your company at the
      </p>
      <h2 className="ev__title">
        {ev.title.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </h2>
      <p className="ev__line">{ev.ofTheir}</p>
      <p className="ev__couple">
        <span>{ev.first}</span>
        <i>with</i>
        <span>{ev.second}</span>
      </p>
      <p className="ev__line ev__parents">
        {ev.childOf}
        {ev.parents.map((h) => (
          <span key={h}>{h}</span>
        ))}
      </p>
      <Rule />
      <div className="ev__date">
        <p className="ev__weekday">{ev.dayName}</p>
        <p className="ev__day">
          {ev.day}
          <sup>{ev.ordinal}</sup>
        </p>
        <p className="ev__month">
          {ev.month} {ev.year}
        </p>
        <p className="ev__time">{ev.time}</p>
      </div>
      <p className="ev__place">
        at <b>{ev.venue}</b>
        {ev.city}
      </p>
    </>
  )
}

/** Time left, on a sage paper tag. */
export function Countdown({ ev }: { ev: WeddingEvent }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  const s = Math.max(0, Math.floor((Date.parse(ev.start) - now) / 1000))
  const units = [
    [Math.floor(s / 86400), 'days'],
    [Math.floor(s / 3600) % 24, 'hours'],
    [Math.floor(s / 60) % 60, 'minutes'],
    [s % 60, 'seconds'],
  ] as const
  return (
    <Slip className="count" label="Countdown">
      {s > 0 ? (
        <>
          <h3>counting the days</h3>
          <div role="timer" aria-label={`${units[0][0]} days to go`}>
            {units.map(([n, l]) => (
              <p key={l} aria-hidden="true">
                <b>{l === 'days' ? n : String(n).padStart(2, '0')}</b>
                {l}
              </p>
            ))}
          </div>
        </>
      ) : (
        <h3>{now > Date.parse(ev.end) ? 'Alhamdulillah' : 'today we celebrate'}</h3>
      )}
    </Slip>
  )
}

/** A painted postcard of the venue. */
export function Postcard({ ev, painting, alt, extra, wide = false }: { ev: WeddingEvent; painting: string; alt: string; extra?: string; wide?: boolean }) {
  return (
    <Slip className={`postcard${wide ? ' postcard--wide' : ''}`} label={`Venue: ${ev.venue}`}>
      <img src={art(painting)} alt={alt} decoding="async" />
      <h3>{ev.venue}</h3>
      {extra && <p className="postcard__time">{extra}</p>}
      <address>
        {ev.address.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </address>
      <a href={ev.mapsUrl} target="_blank" rel="noopener noreferrer">
        View location
        <svg viewBox="0 0 10 10" aria-hidden="true">
          <path d="M1.5 8.5L8.5 1.5M3 1.5h5.5V7" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      </a>
    </Slip>
  )
}

/** Lettering struck into the sheet (painted relief from prepare-art), with live phone links on top. */
function Struck({ ev, stock }: { ev: WeddingEvent; stock: 'sage' | 'blush' }) {
  return (
    <>
      <img className="struck__title" src={art(`rsvp-title-${stock}`)} alt="Kindly RSVP" />
      <div className={`struck struck--${stock}`}>
        <img src={art(`rsvp-people-${stock}`)} alt="" />
        <ul>
          {ev.rsvp.map((c) => (
            <li key={c.tel}>
              <a href={`tel:${c.tel}`} aria-label={`Call ${c.name}, ${c.display}`} />
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}

/** Nikkah & Shendi reply card: an oval of embossed lace paper. */
export function LaceRsvp({ ev }: { ev: WeddingEvent }) {
  return (
    <section className="rsvp" aria-label="Kindly RSVP">
      <img src={art('lace-sage')} alt="" width={1100} height={793} decoding="async" />
      <div className="rsvp__in">
        <Struck ev={ev} stock="sage" />
      </div>
    </section>
  )
}

/** Walima reply card: a scalloped tag on a silk loop, with the parrot roundel. */
export function TagRsvp({ ev }: { ev: WeddingEvent }) {
  return (
    <Card
      shape="scallop"
      stock="blush"
      border="simple"
      className="tag"
      label="Kindly RSVP"
      extra={
        <svg className="tag__loop" viewBox="0 0 80 90" aria-hidden="true">
          <path d="M40 88C18 60 6 30 22 10 30 2 44 4 46 16 48 30 34 52 40 88" fill="none" stroke="#bf8089" strokeWidth="5" strokeLinecap="round" />
          <path d="M40 88C18 60 6 30 22 10 30 2 44 4 46 16 48 30 34 52 40 88" fill="none" stroke="#e9c3c7" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      }
    >
      <i className="tag__eyelet" />
      <img className="tag__roundel" src={art('parrot-roundel')} alt="" width={700} height={704} decoding="async" />
      <Struck ev={ev} stock="blush" />
    </Card>
  )
}

/** The dress colours as one hand-painted fan deck: ladies above, gentlemen below, on a single brass pin. */
export function Fan({ ladies, gentlemen }: { ladies: Swatch[]; gentlemen: Swatch[] }) {
  const strips = (list: Swatch[], base: number, step: number, side: string) =>
    list.map((c, i) => (
      <li key={side + c.name} className={`fan__strip fan__strip--${side}`} data-angle={base + (i - (list.length - 1) / 2) * step} style={{ '--c': c.color, '--a': `${base + (i - (list.length - 1) / 2) * step}deg`, color: c.name === 'Brown' ? '#fff6ea' : undefined } as CSSProperties}>
        <span>{c.name}</span>
      </li>
    ))
  return (
    <div className="fan">
      <h4>Ladies</h4>
      <ul className="fan__deck">
        {strips(gentlemen, 180, -31, 'g')}
        {strips(ladies, 0, 25.5, 'l')}
        <li className="fan__pin" aria-hidden="true" />
      </ul>
      <h4>Gentlemen</h4>
    </div>
  )
}
type Swatch = { name: string; color: string }
