import type { Metadata } from 'next'
import Hero from '@/components/sections/Hero'
import FeaturedWork from '@/components/sections/FeaturedWork'
import PlayIt from '@/components/sections/PlayIt'
import OpenSource from '@/components/sections/OpenSource'
import About from '@/components/sections/About'
import FAQ from '@/components/sections/FAQ'
import Contact from '@/components/sections/Contact'
import '@/styles/home.css'

export const metadata: Metadata = { alternates: { canonical: '/' } }

export default function Home() {
  return (
    <>
      <Hero />
      <FeaturedWork />
      <OpenSource />
      <PlayIt />
      <About />
      <FAQ />
      <Contact />
    </>
  )
}
