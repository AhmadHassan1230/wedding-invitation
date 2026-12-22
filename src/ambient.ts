// Ambient music, started by the guest's tap on the wax seal (a user gesture,
// which mobile browsers require before any audio can play).
//
// If a licensed instrumental is placed at public/audio/ambient.mp3 it is used.
// Otherwise a soft, generated tanpura drone with sparse santoor-like plucks
// (Raag Bhupali notes) plays as a placeholder.

const BASE = import.meta.env.BASE_URL
const MAX_VOLUME = 0.5

let started = false
let shared: AudioContext | null = null

function context() {
  if (shared) return shared
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null
  shared = new Ctx()
  return shared
}

export function startAmbient() {
  if (started) return
  started = true

  // Create and resume synchronously inside the tap so iOS unlocks audio.
  const ctx = context()
  if (!ctx) return
  void ctx.resume()

  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  master.gain.setTargetAtTime(MAX_VOLUME, ctx.currentTime + 0.2, 1.6)

  const audio = new Audio(`${BASE}audio/ambient.mp3`)
  audio.loop = true
  audio.preload = 'auto'
  audio.setAttribute('playsinline', '')

  let stopSynth: (() => void) | null = null

  audio
    .play()
    .then(() => {
      const src = ctx.createMediaElementSource(audio)
      src.connect(master)
    })
    .catch(() => {
      stopSynth = playSynth(ctx, master)
    })

  // Pause politely when the guest leaves the tab or locks the phone.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      void ctx.suspend()
      if (!audio.paused) audio.pause()
    } else {
      void ctx.resume()
      if (!stopSynth && audio.src && audio.readyState > 2) void audio.play().catch(() => {})
    }
  })
}

function playSynth(ctx: AudioContext, out: GainNode) {
  // A gentle room: feedback delay with a low-pass in the loop.
  const wet = ctx.createGain()
  wet.gain.value = 0.32
  const delay = ctx.createDelay(2)
  delay.delayTime.value = 0.42
  const feedback = ctx.createGain()
  feedback.gain.value = 0.38
  const tone = ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = 2400
  delay.connect(tone).connect(feedback).connect(delay)
  tone.connect(wet).connect(out)

  const bus = ctx.createGain()
  bus.connect(out)
  bus.connect(delay)

  // Tanpura-like drone on D: Pa – Sa – Sa – Sa(low)
  const drone = ctx.createGain()
  drone.gain.value = 0.05
  const droneFilter = ctx.createBiquadFilter()
  droneFilter.type = 'lowpass'
  droneFilter.frequency.value = 700
  drone.connect(droneFilter).connect(out)
  const droneFreqs = [73.42, 110.0, 146.83, 146.83 * 1.003]
  const oscs = droneFreqs.map((f, i) => {
    const o = ctx.createOscillator()
    o.type = i === 1 ? 'triangle' : 'sawtooth'
    o.frequency.value = f
    const g = ctx.createGain()
    g.gain.value = i === 1 ? 0.5 : 0.22
    o.connect(g).connect(drone)
    o.start()
    return o
  })
  // Slow breathing swell on the drone
  const lfo = ctx.createOscillator()
  lfo.frequency.value = 0.07
  const lfoDepth = ctx.createGain()
  lfoDepth.gain.value = 0.02
  lfo.connect(lfoDepth).connect(drone.gain)
  lfo.start()

  // Bhupali: Sa Re Ga Pa Dha on D (D E F# A B)
  const scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99]
  let last = 0

  const pluck = (freq: number, at: number, vel: number) => {
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(0.11 * vel, at + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0008, at + 3.2)
    g.connect(bus)
    ;[1, 2, 3.01].forEach((h, i) => {
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.value = freq * h
      const hg = ctx.createGain()
      hg.gain.value = [1, 0.28, 0.08][i]
      o.connect(hg).connect(g)
      o.start(at)
      o.stop(at + 3.4)
    })
  }

  let timer = 0
  const phrase = () => {
    const now = ctx.currentTime + 0.05
    // A short, stepwise phrase of 2–4 notes, like a santoor player noodling.
    const count = 2 + Math.floor(Math.random() * 3)
    let idx = last
    for (let i = 0; i < count; i++) {
      idx = Math.max(0, Math.min(scale.length - 1, idx + (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 2))))
      pluck(scale[idx], now + i * 0.32, 0.55 + Math.random() * 0.45)
    }
    last = idx
    timer = window.setTimeout(phrase, 2600 + Math.random() * 2600)
  }
  timer = window.setTimeout(phrase, 900)

  return () => {
    window.clearTimeout(timer)
    oscs.forEach((o) => o.stop())
    lfo.stop()
  }
}
