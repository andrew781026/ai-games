import { watchEffect } from 'vue'
import type { Player } from './logic'
import { settings } from '../settings'

let ctx: AudioContext | null = null
let sfxBus: GainNode | null = null
let musicBus: GainNode | null = null

/** Lazily create the AudioContext with separate effect and music volume buses. */
export function audio(): AudioContext | null {
  try {
    if (!ctx) {
      ctx = new AudioContext()
      sfxBus = ctx.createGain()
      musicBus = ctx.createGain()
      sfxBus.connect(ctx.destination)
      musicBus.connect(ctx.destination)
      applyVolumes()
    }
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

export const getMusicBus = () => musicBus

function applyVolumes() {
  if (!ctx || !sfxBus || !musicBus) return
  const t = ctx.currentTime
  const sfx = settings.muted || !settings.sfxOn ? 0 : settings.sfxVolume
  const music = settings.muted ? 0 : settings.musicVolume * 0.6
  sfxBus.gain.setTargetAtTime(sfx, t, 0.03)
  musicBus.gain.setTargetAtTime(music, t, 0.08)
}

watchEffect(() => {
  // Touch the reactive fields so this re-runs whenever they change.
  void [settings.muted, settings.sfxOn, settings.sfxVolume, settings.musicVolume]
  applyVolumes()
})

const silent = () => settings.muted || !settings.sfxOn

/** One tone with a pitch glide and a soft attack/decay envelope. */
function tone(
  ac: AudioContext, type: OscillatorType,
  from: number, to: number, start: number, dur: number, vol = 0.18,
) {
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, start)
  osc.frequency.exponentialRampToValueAtTime(to, start + dur)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  osc.connect(gain).connect(sfxBus!)
  osc.start(start)
  osc.stop(start + dur + 0.02)
}

/** Kitty: a little rising-then-falling "mew". Bunny: a bouncy double "boop". */
export function playPlace(player: Player) {
  if (silent()) return
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime
  if (player === 'X') {
    tone(ac, 'triangle', 700, 1150, t, 0.09)
    tone(ac, 'triangle', 1150, 620, t + 0.09, 0.16)
  } else {
    tone(ac, 'sine', 420, 760, t, 0.09, 0.22)
    tone(ac, 'sine', 560, 980, t + 0.1, 0.11, 0.18)
  }
}

/** A sparkly rising arpeggio with a shimmering final chord, after the place sound. */
export function playWin() {
  if (silent()) return
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime + 0.28
  const notes = [523.25, 659.25, 783.99, 1046.5] // C5 E5 G5 C6
  notes.forEach((f, i) => tone(ac, 'triangle', f, f * 1.01, t + i * 0.1, 0.18, 0.16))
  const end = t + notes.length * 0.1
  for (const f of [1046.5, 1318.5, 1568]) tone(ac, 'sine', f, f * 1.005, end, 0.7, 0.09)
  tone(ac, 'sine', 2093, 2637, end + 0.05, 0.35, 0.05) // twinkle on top
}

/** A soft, sleepy "aww" for a tie: gentle descending notes and a yawn-like glide. */
export function playDraw() {
  if (silent()) return
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime + 0.28
  tone(ac, 'sine', 659.25, 655, t, 0.22, 0.13) // E5
  tone(ac, 'sine', 523.25, 520, t + 0.2, 0.22, 0.13) // C5
  tone(ac, 'triangle', 440, 330, t + 0.42, 0.6, 0.1) // A4 sliding down, like a yawn
}

/** A cute "womp womp womp wommmp" for when the computer beats you. */
export function playLose() {
  if (silent()) return
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime + 0.28
  const notes = [392, 370, 349.2] // G4 F#4 F4
  notes.forEach((f, i) => tone(ac, 'triangle', f, f * 0.97, t + i * 0.24, 0.22, 0.14))

  // Final long note (E4) with a wobbly vibrato that droops at the end.
  const start = t + notes.length * 0.24
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  const lfo = ac.createOscillator()
  const depth = ac.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(329.6, start)
  osc.frequency.exponentialRampToValueAtTime(290, start + 0.8)
  lfo.frequency.value = 7
  depth.gain.value = 9
  lfo.connect(depth).connect(osc.frequency)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(0.15, start + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.85)
  osc.connect(gain).connect(sfxBus!)
  osc.start(start); lfo.start(start)
  osc.stop(start + 0.9); lfo.stop(start + 0.9)
}
