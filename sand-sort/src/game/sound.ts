import { reactive, watch } from 'vue'

const SETTINGS_KEY = 'sand-sort-settings'

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}')
    return { sound: s.sound !== false, marks: !!s.marks }
  } catch {
    return { sound: true, marks: false }
  }
}

/** Sound on/off and color-blind marks on/off, saved between visits. */
export const settings = reactive(load())
watch(settings, (s) => {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)) } catch { /* ignore */ }
})

let ctx: AudioContext | null = null
let noise: AudioBuffer | null = null

function audio(): AudioContext | null {
  if (!settings.sound) return null
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

function tone(freq: number, start: number, dur: number, vol = 0.18, type: OscillatorType = 'sine') {
  const a = audio()
  if (!a) return
  const t = a.currentTime + start
  const osc = a.createOscillator()
  const gain = a.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(gain).connect(a.destination)
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

/** Soft click when a bucket is picked up. */
export const playPick = () => tone(660, 0, 0.09, 0.12, 'triangle')

/** "Bonk" for a pour that isn't allowed. */
export const playNope = () => tone(160, 0, 0.14, 0.14, 'square')

/** A shhhh of sand: band-passed noise, longer for more layers. */
export function playPour(layers: number) {
  const a = audio()
  if (!a) return
  if (!noise) {
    noise = a.createBuffer(1, a.sampleRate, a.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const t = a.currentTime
  const dur = 0.25 + layers * 0.1
  const src = a.createBufferSource()
  src.buffer = noise
  const filter = a.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(2600, t)
  filter.frequency.linearRampToValueAtTime(1400, t + dur)
  filter.Q.value = 0.8
  const gain = a.createGain()
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(0.35, t + 0.05)
  gain.gain.setValueAtTime(0.35, t + dur - 0.1)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(filter).connect(gain).connect(a.destination)
  src.start(t)
  src.stop(t + dur + 0.02)
}

/** Little chime when a bucket fills with one color. */
export function playComplete() {
  tone(1047, 0.05, 0.25, 0.12)
  tone(1319, 0.13, 0.35, 0.12)
}

/** Happy arpeggio for clearing the level. */
export function playWin() {
  ;[523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.4, 0.14, 'triangle'))
}
