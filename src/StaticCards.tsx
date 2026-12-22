import { useEffect } from 'react'
import { intro, shendi, walima, type WeddingEvent } from './content'
import { Card, Defs } from './ornaments'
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

export function StaticCard({ which }: { which: string }) {
  useEffect(() => {
    document.documentElement.classList.add('is-static')
  }, [])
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
