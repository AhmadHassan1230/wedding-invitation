// The song, started by the guest's tap on the wax seal (phones only allow sound after a touch).
// public/audio/ambient.mp3 is already trimmed, levelled and faded at both ends, so it can simply loop:
// one plain audio element, no audio graph, nothing for an old phone to compute while the card opens.

let song: HTMLAudioElement | null = null
let playing = false

const load = () => {
  if (song) return song
  song = new Audio(`${import.meta.env.BASE_URL}audio/ambient.mp3`)
  song.loop = true
  song.preload = 'auto'
  return song
}

/** Fetch it quietly once the page has settled, so it is ready at the tap. */
export const warmAmbient = () => void window.setTimeout(() => load().load(), 2500)

export function startAmbient() {
  if (playing) return
  playing = true
  const go = () => void load().play().catch(() => (playing = false))
  go()
  // Pause politely when the guest leaves the tab or locks the phone.
  document.addEventListener('visibilitychange', () => (document.hidden ? song?.pause() : go()))
}
