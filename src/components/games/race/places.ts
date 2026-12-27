import { AFTERNOON, DUSK, NIGHT, type Hour, type Surface } from '../shared/look'
import type { Place } from './circuits'
import type { Town } from './town'

export interface Setting {
  hour: Hour
  ground: Surface
  land: string
  /** Colour of the open country further out, if it is not the same, and of the hills on the horizon. */
  wild?: string
  far?: string
  /** What grows here: broad trees, or firs as well. */
  firs?: boolean
  /** The two tones of mown grass, or paint, beside the road. */
  edge: [string, string]
  /** Trees to try to plant, and how much open field to leave between woods. */
  trees: number
  open: number
  tones: string[]
  /** Farmland behind the barriers: colours, and how much each is a crop rather than grass. */
  fields?: [string, number][]
  /** Car parks, tents, hedges and balloons. */
  fair?: boolean
  /** Metres of earth piled up round the corners for people to stand on. */
  bank?: number
  /** Houses and flats: how far apart, how many of the plots are used, how tall. */
  town?: { step: number; keep: number; tall: number }
  /** Streets with towers. */
  city?: Town
  /** Small painted houses packed up the hills outside the lap: how high those rise, and the ground between them. */
  barrio?: { bowl: number; soil: string }
  /** A lake inside the lap: x, z and how wide. */
  pond?: [number, number, number]
  /** Walls right beside the road, as on a street circuit. */
  street?: boolean
  palms?: boolean
  lamps?: boolean
  /** How wild the country is behind the barriers. */
  hills: number
  /** Light from the masts, and how much of it. */
  flood?: [string, number]
  /** Kerb blocks, one colour after the other. */
  kerb: string[]
  /** Stripes on tarmac run-off, from the road outwards. */
  stripes: string[]
}

const GREEN = ['#ffffff', '#f2f5d0', '#dff0c0', '#ffe9a8']
const SUMMER: [string, number][] = [['#f4f6d8', 0], ['#cfae62', 1], ['#e2f0c0', 0], ['#a8a763', 0.8], ['#b9d39a', 0], ['#ffffff', 0]]
const FIELD: Setting = {
  hour: AFTERNOON,
  ground: 'grass',
  land: '#dfe0b4',
  edge: ['#fbffd2', '#d3dcaa'],
  trees: 1500,
  open: -0.1,
  tones: GREEN,
  hills: 1,
  kerb: ['#b3221a', '#e6e0d4'],
  stripes: [],
}
const OPEN = { fields: SUMMER, fair: true, bank: 4 }

export const SETTINGS: Record<Place | 'made', Setting> = {
  made: { ...FIELD, ...OPEN, trees: 900, open: -0.25, tones: [...GREEN, '#ffcf8a'] },
  monaco: { ...FIELD, ground: 'paving', land: '#d8ccba', wild: '#dfe0b0', edge: ['#c9bfb0', '#c9bfb0'], trees: 420, open: -3, town: { step: 25, keep: 0.8, tall: 26 }, street: true, palms: true, hills: 2.6 },
  singapore: {
    ...FIELD,
    hour: NIGHT,
    ground: 'sand',
    land: '#ffffff',
    far: '#23262c',
    edge: ['#8d8f92', '#8d8f92'],
    city: { paving: { pitch: 50, tones: ['#6a6b70', '#3f5a34', '#26272c'], parks: 0.17, lamps: 1, mixed: 0.34 }, keep: 0.93, tall: 58, core: [-0.72, 1.02, 210, 165] },
    street: true,
    lamps: true,
    hills: 0.2,
    flood: ['#fff3e0', 1.5],
  },
  abudhabi: {
    ...FIELD,
    hour: DUSK,
    ground: 'sand',
    land: '#ffffff',
    far: '#d9b48c',
    edge: ['#8f9296', '#8f9296'],
    city: { paving: { pitch: 112, tones: ['#d6b087', '#98a064', '#7d756e'], parks: 0.13, lamps: 0.55, mixed: 0.07 }, keep: 0.42, tall: 24, core: [0.5, -1.2, 240, 118] },
    palms: true,
    lamps: true,
    hills: 0.5,
    flood: ['#fff0dc', 0.5],
    kerb: ['#1c5f9e', '#e6e8ea'],
    stripes: ['#2a7fae', '#dfe4e6', '#1c4f86'],
  },
  silverstone: { ...FIELD, ...OPEN, trees: 700, open: 0.7, hills: 0.6 },
  monza: { ...FIELD, ...OPEN, bank: 3, trees: 1700, open: -1.1, hills: 0.7, kerb: ['#b3221a', '#e6e0d4', '#2a7a45', '#e6e0d4'] },
  spa: { ...FIELD, ...OPEN, fields: [['#f4f6d8', 0], ['#e2f0c0', 0], ['#c0a865', 1], ['#d3e6b0', 0], ['#ffffff', 0], ['#b9d39a', 0]], firs: true, trees: 1900, open: -1.3, tones: ['#c9dcc0', '#b7d0b0', '#e6efc6'], hills: 2.6 },
  interlagos: { ...FIELD, bank: 4, trees: 760, open: 0, land: '#e6d9a4', barrio: { bowl: 27, soil: '#b7a692' }, pond: [44, 112, 50], hills: 1.1 },
  austin: { ...FIELD, ...OPEN, bank: 5, fields: [['#f6dfa6', 0], ['#bda065', 1], ['#e9e0a8', 0], ['#a08a58', 0.9], ['#ffe9b8', 0], ['#d8d9a0', 0]], trees: 760, open: 0.4, land: '#f0dca0', edge: ['#a3a09c', '#a3a09c'], hills: 1.2, kerb: ['#b3221a', '#e6e0d4', '#27418a', '#e6e0d4'], stripes: ['#a8261e', '#e6e0d4', '#27418a'] },
}
