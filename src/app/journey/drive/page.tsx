import type { Metadata } from 'next'
import DriveGame from '@/components/games/drive/DriveGame'

export const metadata: Metadata = {
  title: 'Seven fares before dark',
  description: 'Drive a black and yellow taxi around a small Mumbai at sunset, where every passenger is one of my projects.',
}

export default function DrivePage() {
  return <DriveGame />
}
