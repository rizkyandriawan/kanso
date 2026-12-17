type Wave = OscillatorType

interface ToneOptions {
  freq: number
  to?: number
  type?: Wave
  at?: number
  dur?: number
  gain?: number
}

interface NoiseOptions {
  at?: number
  dur?: number
  gain?: number
  cutoff?: number
}

export type SoundName =
  | 'tap'
  | 'pick'
  | 'drop'
  | 'open'
  | 'close'
  | 'add'
  | 'check'
  | 'uncheck'
  | 'delete'
  | 'toggle'
  | 'celebrate'
  | 'undo'

let audio: AudioContext | null = null
let master: GainNode | null = null
let enabled = true

export function setSoundEnabled(value: boolean): void {
  enabled = value
}

function getContext(): AudioContext | null {
  if (!enabled || typeof window === 'undefined') return null
  if (!audio) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    try {
      audio = new Ctor()
      master = audio.createGain()
      master.gain.value = 0.85
      master.connect(audio.destination)
    } catch {
      audio = null
      master = null
      return null
    }
  }
  if (audio.state === 'suspended') void audio.resume()
  return audio
}

function tone(ctx: AudioContext, { freq, to, type = 'sine', at = 0, dur = 0.14, gain = 0.03 }: ToneOptions) {
  const start = ctx.currentTime + at
  const osc = ctx.createOscillator()
  const env = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  if (to && to !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + dur)
  }
  env.gain.setValueAtTime(0.0001, start)
  env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + Math.min(0.018, dur * 0.25))
  env.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  osc.connect(env)
  env.connect(master ?? ctx.destination)
  osc.start(start)
  osc.stop(start + dur + 0.04)
}

function noise(ctx: AudioContext, { at = 0, dur = 0.06, gain = 0.025, cutoff = 500 }: NoiseOptions) {
  const start = ctx.currentTime + at
  const frames = Math.max(1, Math.floor(ctx.sampleRate * dur))
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < frames; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / frames)
  }
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = cutoff
  const env = ctx.createGain()
  env.gain.setValueAtTime(gain, start)
  env.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  source.connect(filter)
  filter.connect(env)
  env.connect(master ?? ctx.destination)
  source.start(start)
}

export function playSound(name: SoundName): void {
  const ctx = getContext()
  if (!ctx) return
  switch (name) {
    case 'tap':
      tone(ctx, { freq: 520, to: 430, type: 'triangle', dur: 0.055, gain: 0.022 })
      break
    case 'pick':
      tone(ctx, { freq: 420, to: 560, type: 'triangle', dur: 0.08, gain: 0.03 })
      noise(ctx, { dur: 0.035, gain: 0.012, cutoff: 1800 })
      break
    case 'drop':
      tone(ctx, { freq: 185, to: 90, type: 'sine', dur: 0.11, gain: 0.075 })
      noise(ctx, { dur: 0.055, gain: 0.032, cutoff: 420 })
      break
    case 'open':
      tone(ctx, { freq: 523.25, dur: 0.13, gain: 0.03 })
      tone(ctx, { freq: 783.99, at: 0.055, dur: 0.18, gain: 0.024 })
      break
    case 'close':
      tone(ctx, { freq: 440, to: 310, dur: 0.14, gain: 0.026 })
      break
    case 'add':
      tone(ctx, { freq: 659.25, dur: 0.14, gain: 0.036 })
      tone(ctx, { freq: 987.77, at: 0.07, dur: 0.22, gain: 0.028 })
      break
    case 'check':
      tone(ctx, { freq: 783.99, dur: 0.11, gain: 0.032 })
      tone(ctx, { freq: 1046.5, at: 0.06, dur: 0.18, gain: 0.022 })
      break
    case 'uncheck':
      tone(ctx, { freq: 493.88, to: 392, type: 'triangle', dur: 0.09, gain: 0.022 })
      break
    case 'delete':
      tone(ctx, { freq: 350, to: 150, type: 'triangle', dur: 0.17, gain: 0.036 })
      noise(ctx, { at: 0.02, dur: 0.08, gain: 0.018, cutoff: 900 })
      break
    case 'toggle':
      tone(ctx, { freq: 720, to: 840, type: 'triangle', dur: 0.05, gain: 0.02 })
      break
    case 'undo':
      tone(ctx, { freq: 392, dur: 0.11, gain: 0.028 })
      tone(ctx, { freq: 523.25, at: 0.075, dur: 0.16, gain: 0.024 })
      break
    case 'celebrate': {
      const notes = [523.25, 659.25, 783.99, 1046.5]
      notes.forEach((freq, index) => {
        tone(ctx, {
          freq,
          type: index === notes.length - 1 ? 'sine' : 'triangle',
          at: index * 0.075,
          dur: 0.32,
          gain: index === notes.length - 1 ? 0.036 : 0.026,
        })
      })
      tone(ctx, { freq: 1567.98, at: 0.34, dur: 0.42, gain: 0.016 })
      noise(ctx, { at: 0.28, dur: 0.35, gain: 0.012, cutoff: 6500 })
      break
    }
  }
}
