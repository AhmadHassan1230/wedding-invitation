import { useEffect } from 'react'
import { intro, shendi, walima, type WeddingEvent } from './content'
import { outline, toPath } from './geometry'
import { Illumination } from './Illumination'
import { Card, Defs } from './ornaments'
import { version } from './version'
import { art, EventText, Monogram } from './pieces'

/**
 * Fixed compositions rendered at 2× by scripts/render-cards.mjs:
 * ?card=shendi | walima → 540 × 960 for WhatsApp, ?card=og → 600 × 315 link preview.
 */
function EventCard({ ev }: { ev: WeddingEvent }) {
  const isShendi = ev.id === 'shendi'
  return (
    <div className={`still still--${ev.id}`}>
      <Card shape="cusped" stock={isShendi ? 'ivory' : 'sage'} border="gilt" band={isShendi ? 'sage' : 'ivory'} className={`ev${isShendi ? '' : ' ev--walima'}`}>
        <EventText ev={ev} art={isShendi ? undefined : 'walima-pavilion'} />
        <p className="still__rsvp">
          <i>Kindly RSVP</i>
          {ev.rsvp.map((c) => (
            <span key={c.tel}>
              {c.name}
              <b>{c.display}</b>
            </span>
          ))}
        </p>
      </Card>
      {isShendi && <img className="hero hero--shendi" src={art('shendi-still-life')} alt="" />}
    </div>
  )
}

/** The closed card's paper, border and embossing: photographed by scripts/bake-gate.mjs. */
function GateFace() {
  const [w, h] = [340, 673]
  const at = (d: number) => toPath(outline('arch', w, h, d, 2.5))
  return (
    <div className="gateface">
      <span className="gateface__emboss" style={{ clipPath: `path('${at(41)}')` }} />
      <Illumination src={`${import.meta.env.BASE_URL}art/border-sage.webp`} shape="arch" w={w} h={h} inset={6.5} band={28} />
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        {[3.6, 37, 40.5].map((d, i) => (
          <path key={d} d={at(d)} strokeWidth={[0.9, 1.3, 0.6][i]} />
        ))}
      </svg>
    </div>
  )
}

export function StaticCard({ which }: { which: string }) {
  useEffect(() => {
    document.documentElement.classList.add('is-static')
  }, [])
  if (which === 'liner') return <div className="gateface gateface--liner" />
  if (which === 'gate')
    return (
      <>
        <Defs />
        <GateFace />
      </>
    )
  return (
    <>
      <Defs />
      {which === 'og' ? (
        <div className="still still--og">
          <Card shape="rect" border="gilt" band="rose">
            <Monogram />
            <p className="front__names">
              {intro.bride} <i>&amp;</i> {intro.groom}
            </p>
            <p className="og__line">
              {{ both: '', 'nikkah-shendi': 'Nikkah & Shendi · ', walima: 'Walima · ' }[version]}
              {intro.dates} · {intro.places}
            </p>
          </Card>
        </div>
      ) : (
        <EventCard ev={which === 'walima' ? walima : shendi} />
      )}
    </>
  )
}
