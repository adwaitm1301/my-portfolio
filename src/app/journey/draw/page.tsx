import type { Metadata } from 'next'
import DrawGame from '@/components/games/draw/DrawGame'

export const metadata: Metadata = {
  title: 'Fool the AI',
  description: 'Draw something, watch a small neural network recognise it, then change its mind with as little ink as you can.',
}

export default function DrawPage() {
  return <DrawGame />
}
