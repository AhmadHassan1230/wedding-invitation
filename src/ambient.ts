// The song, started by the guest's tap on the wax seal (phones only allow sound after a touch).
// public/audio/song.m4a is the chorus (0:45–1:33) three times over, joined on the beat, so it never fades away
// mid-visit and then simply loops. One plain audio element, nothing for an old phone to compute.
// Never call load() on a song that may be playing: it resets it to silence.

let song: HTMLAudioElement | null = null
let wanted = false

const get = () => {
  if (song) return song
  song = new Audio()
  song.preload = 'auto'
  song.loop = true
  song.src = `${import.meta.env.BASE_URL}audio/song.m4a`
  return song
}

const play = () => {
  if (!wanted || document.hidden) return
  const s = get()
  if (s.error) s.load() // the connection dropped: fetch it again
  if (s.paused) void s.play().catch(() => {}) // refused or interrupted: the next touch tries again
}

/** Fetch it quietly once the page has settled, so it is ready at the tap. */
export const warmAmbient = () => void window.setTimeout(get, 2500)

export function startAmbient() {
  if (wanted) return
  wanted = true
  play()
  // Pause politely when the guest leaves the tab or locks the phone, and carry on when they return.
  document.addEventListener('visibilitychange', () => (document.hidden ? song?.pause() : play()))
  window.addEventListener('pageshow', play)
  // Some phones only allow sound to resume on a touch (after a call, or after coming back from Maps).
  for (const touch of ['touchend', 'click']) document.addEventListener(touch, play, { passive: true })
}
