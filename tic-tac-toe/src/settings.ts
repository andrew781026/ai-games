import { reactive, watch, watchEffect } from 'vue'

export type Theme = 'auto' | 'candy' | 'mint' | 'sky' | 'peach' | 'lemon' | 'night'
export type Track = 'none' | 'lullaby' | 'bouncy' | 'dreamy'

export const THEMES: { value: Theme; label: string; swatch: string }[] = [
  { value: 'auto', label: 'Auto', swatch: 'linear-gradient(135deg, #ffe3ef 50%, #2b1a33 50%)' },
  { value: 'candy', label: 'Cotton Candy', swatch: 'linear-gradient(160deg, #ffe3ef, #e9e0ff)' },
  { value: 'mint', label: 'Mint', swatch: 'linear-gradient(160deg, #dcfbea, #d9f1ff)' },
  { value: 'sky', label: 'Sky', swatch: 'linear-gradient(160deg, #dcefff, #e6e3ff)' },
  { value: 'peach', label: 'Peach', swatch: 'linear-gradient(160deg, #ffe6d5, #ffd9e6)' },
  { value: 'lemon', label: 'Lemon', swatch: 'linear-gradient(160deg, #fff6c9, #ffe3ef)' },
  { value: 'night', label: 'Night', swatch: 'linear-gradient(160deg, #2b1a33, #1d1838)' },
]

export const TRACKS: { value: Track; label: string }[] = [
  { value: 'none', label: '🔕 None' },
  { value: 'lullaby', label: '🧸 Lullaby' },
  { value: 'bouncy', label: '🎈 Bouncy' },
  { value: 'dreamy', label: '☁️ Dreamy' },
]

const KEY = 'kitty-bunny-settings'

const defaults = {
  theme: 'auto' as Theme,
  muted: false,
  sfxOn: true,
  sfxVolume: 0.8,
  music: 'none' as Track,
  musicVolume: 0.5,
}

function load(): typeof defaults {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = { ...defaults, ...JSON.parse(raw) }
      if (!THEMES.some((t) => t.value === s.theme)) s.theme = defaults.theme
      if (!TRACKS.some((t) => t.value === s.music)) s.music = defaults.music
      return s
    }
    // Carry over the older standalone mute flag.
    if (localStorage.getItem('kitty-bunny-muted') === '1') return { ...defaults, muted: true }
  } catch { /* storage unavailable */ }
  return { ...defaults }
}

export const settings = reactive(load())

watch(settings, (s) => {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ }
})

watchEffect(() => {
  document.documentElement.dataset.bg = settings.theme
})
