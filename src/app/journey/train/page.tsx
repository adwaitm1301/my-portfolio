import type { Metadata } from 'next'
import TrainGame from '@/components/games/train/TrainGame'

export const metadata: Metadata = {
  title: 'Train it, then race it',
  description: 'Watch 40 tiny neural networks learn to drive Monaco, Singapore, Spa and other Grand Prix circuits from nothing, then race the best one.',
}

export default function TrainPage() {
  return <TrainGame />
}
