import { watch } from 'vue'
import { settings, type Track } from '../settings'
import { audio, getMusicBus } from './sound'

type Song = {
  bpm: number
  /** Melody notes as MIDI numbers, one per eighth-note step (null = rest). */
  melody: (number | null)[]
  /** Bass notes per step (null = keep the previous note ringing). */
  bass: (number | null)[]
  lead: OscillatorType
  leadLen: number // note length in steps
  leadVol: number
  bassLen: number
}

const _ = null

const SONGS: Record<Exclude<Track, 'none'>, Song> = {
  // Music-box waltz in C major, 6 eighth-notes per bar.
  lullaby: {
    bpm: 92, lead: 'triangle', leadLen: 1.6, leadVol: 0.13, bassLen: 5.5,
    melody: [
      76, _, 79, _, 84, _, 83, _, 79, _, 76, _,
      77, _, 81, _, 86, _, 84, _, 83, _, 79, _,
      76, _, 79, _, 84, _, 86, _, 83, _, 79, _,
      81, _, 77, _, 74, _, 72, _, _, _, _, _,
    ],
    bass: [
      48, _, _, _, _, _, 43, _, _, _, _, _,
      41, _, _, _, _, _, 43, _, _, _, _, _,
      48, _, _, _, _, _, 43, _, _, _, _, _,
      41, _, _, _, _, _, 48, _, _, _, _, _,
    ],
  },
  // Upbeat, hoppy pentatonic tune, 8 eighth-notes per bar.
  bouncy: {
    bpm: 128, lead: 'square', leadLen: 0.7, leadVol: 0.05, bassLen: 0.9,
    melody: [
      72, 76, 79, 76, 81, 79, 76, _,
      74, 76, 79, _, 76, 74, 72, _,
      72, 76, 79, 81, 84, 81, 79, 76,
      74, _, 79, _, 72, _, _, _,
    ],
    bass: [
      48, _, 43, _, 48, _, 43, _,
      43, _, 50, _, 43, _, 50, _,
      45, _, 52, _, 41, _, 48, _,
      43, _, 43, _, 48, _, 48, _,
    ],
  },
  // Slow, floaty arpeggios over Fmaj7 – Em7 – Dm7 – Cmaj7.
  dreamy: {
    bpm: 72, lead: 'sine', leadLen: 3, leadVol: 0.12, bassLen: 7.5,
    melody: [
      65, 69, 72, 76, 72, 69, _, _,
      64, 67, 71, 74, 71, 67, _, _,
      62, 65, 69, 72, 69, 65, _, _,
      60, 64, 67, 71, 67, 64, 72, _,
    ],
    bass: [
      41, _, _, _, _, _, _, _,
      40, _, _, _, _, _, _, _,
      38, _, _, _, _, _, _, _,
      36, _, _, _, _, _, _, _,
    ],
  },
}

const freq = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

function note(
  ac: AudioContext, out: AudioNode, type: OscillatorType,
  midi: number, start: number, dur: number, vol: number,
) {
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = type
  osc.frequency.value = freq(midi)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  osc.connect(gain).connect(out)
  osc.start(start)
  osc.stop(start + dur + 0.05)
}

let timer: ReturnType<typeof setInterval> | undefined
let step = 0
let nextTime = 0

function stop() {
  clearInterval(timer)
  timer = undefined
}

function start(track: Track) {
  stop()
  if (track === 'none') return
  const ac = audio()
  const bus = getMusicBus()
  if (!ac || !bus) return
  const song = SONGS[track]
  const stepDur = 60 / song.bpm / 2 // eighth notes
  step = 0
  nextTime = ac.currentTime + 0.1

  // Look-ahead scheduler: queue any steps due in the next 150 ms.
  timer = setInterval(() => {
    while (nextTime < ac.currentTime + 0.15) {
      const i = step % song.melody.length
      const m = song.melody[i]
      const b = song.bass[i]
      if (m !== null) note(ac, bus, song.lead, m, nextTime, stepDur * song.leadLen, song.leadVol)
      if (b !== null) note(ac, bus, 'sine', b, nextTime, stepDur * song.bassLen, 0.12)
      nextTime += stepDur
      step++
    }
  }, 30)
}

/** Start or switch the background music to match the settings. */
export function syncMusic() {
  start(settings.music)
}

export function initMusic() {
  watch(() => settings.music, syncMusic)
  // Browsers only allow audio after a user gesture, so wait for the first one.
  if (settings.music !== 'none') {
    const kick = () => {
      if (!timer) syncMusic()
      window.removeEventListener('pointerdown', kick)
      window.removeEventListener('keydown', kick)
    }
    window.addEventListener('pointerdown', kick)
    window.addEventListener('keydown', kick)
  }
}
