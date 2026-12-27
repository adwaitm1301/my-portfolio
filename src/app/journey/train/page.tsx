import type { Metadata } from 'next'
import RaceGame from '@/components/games/race/RaceGame'

export const metadata: Metadata = {
  title: 'Grand Prix',
  description: 'Race seven neural network drivers on Monaco, Singapore, Spa and other Grand Prix circuits.',
}

export default function RacePage() {
  return <RaceGame />
}
