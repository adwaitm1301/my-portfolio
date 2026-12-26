import { AFTERNOON, DUSK, NIGHT, type Hour, type Surface } from '../shared/look'
import type { Place } from './circuits'

export interface Setting {
  hour: Hour
  ground: Surface
  land: string
  /** The two tones of mown grass, or paint, beside the road. */
  edge: [string, string]
  /** Trees to try to plant, and how much open field to leave between woods. */
  trees: number
  open: number
  tones: string[]
  /** Tall buildings, seaside flats, or none. */
  town?: { kind: 'tower' | 'deco'; step: number; keep: number; tall: number }
  /** Walls right beside the road, as on a street circuit. */
  street?: boolean
  palms?: boolean
  lamps?: boolean
  /** Part of the lap with water along its left side. */
  sea?: [number, number]
  hills: number
}

const GREEN = ['#ffffff', '#f2f5d0', '#dff0c0', '#ffe9a8']
const FIELD: Setting = {
  hour: AFTERNOON,
  ground: 'grass',
  land: '#dfe0b4',
  edge: ['#fbffd2', '#d3dcaa'],
  trees: 1500,
  open: -0.1,
  tones: GREEN,
  hills: 1,
}

export const SETTINGS: Record<Place | 'made', Setting> = {
  made: { ...FIELD, trees: 1000, open: -0.25, tones: [...GREEN, '#ffcf8a'] },
  monaco: { ...FIELD, ground: 'paving', land: '#d8ccba', edge: ['#c9bfb0', '#c9bfb0'], trees: 700, open: -3, town: { kind: 'deco', step: 25, keep: 0.8, tall: 26 }, street: true, palms: true, sea: [0.47, 0.885], hills: 3.4 },
  singapore: { ...FIELD, hour: NIGHT, land: '#a9b48a', edge: ['#8d8f92', '#8d8f92'], trees: 500, open: -0.2, town: { kind: 'tower', step: 40, keep: 0.62, tall: 78 }, street: true, lamps: true, hills: 0.3 },
  abudhabi: { ...FIELD, hour: DUSK, ground: 'sand', land: '#d9b48c', edge: ['#6f98a6', '#6f98a6'], trees: 0, open: 0, town: { kind: 'tower', step: 74, keep: 0.4, tall: 52 }, palms: true, lamps: true, hills: 0.35 },
  silverstone: { ...FIELD, trees: 700, open: 0.7, hills: 0.5 },
  monza: { ...FIELD, trees: 2600, open: -1.1 },
  spa: { ...FIELD, trees: 3000, open: -1.3, tones: ['#c9dcc0', '#b7d0b0', '#e6efc6'], hills: 3 },
  interlagos: { ...FIELD, trees: 800, open: 0.3, land: '#e6d9a4', town: { kind: 'deco', step: 44, keep: 0.3, tall: 20 }, hills: 1.8 },
  austin: { ...FIELD, trees: 900, open: 0.4, land: '#f0dca0', edge: ['#f6eab6', '#dccf98'], hills: 1.2 },
}
