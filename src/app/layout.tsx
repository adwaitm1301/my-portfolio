import type { Metadata } from 'next'
import Script from 'next/script'
import { Funnel_Display, Playfair_Display, Rethink_Sans } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import '@/styles/globals.css'
import Navigation from '@/components/layout/Navigation'
import Footer from '@/components/layout/Footer'
import CommandPalette from '@/components/shared/CommandPalette'
import EasterEggs from '@/components/shared/EasterEggs'
import SiteChrome from '@/components/shared/SiteChrome'

const funnel = Funnel_Display({
  subsets: ['latin'],
  variable: '--font-funnel',
  weight: ['400', '500', '600', '700'],
})

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  style: ['italic', 'normal'],
  weight: ['400', '500', '600'],
})

const rethink = Rethink_Sans({
  subsets: ['latin'],
  variable: '--font-rethink',
  weight: ['400', '500', '600', '700'],
})

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Adwait M. | Building AI systems that actually learn',
    template: '%s | Adwait M.',
  },
  description:
    'Undergrad @ BITS Pilani. I build machine learning and deep learning systems, and tools like Argue Back, with merged pull requests in Apache Superset and OpenAI Whisper.',
  keywords: [
    'Adwait M',
    'machine learning',
    'deep learning',
    'open source',
    'BITS Pilani',
    'full-stack developer',
    'AI portfolio',
  ],
  openGraph: {
    type: 'website',
    url: siteUrl,
    siteName: 'Adwait M.',
    title: 'Adwait M. | Building AI systems that actually learn',
    description:
      'Undergrad @ BITS Pilani. I build machine learning and deep learning systems, from model training through production deployment.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Adwait M. | Building AI systems that actually learn',
    description:
      'Undergrad @ BITS Pilani. I build machine learning and deep learning systems, from model training through production deployment.',
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: '/images/favicon-192.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: '/images/apple-touch-icon.png',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body
        className={`${funnel.variable} ${playfair.variable} ${rethink.variable} text-white antialiased`}
      >
        <SiteChrome>
        <Navigation />
        </SiteChrome>
        <main>{children}</main>
        <SiteChrome>
        <Footer />
        <CommandPalette />
        <EasterEggs />
        </SiteChrome>
        <Analytics />
        <SpeedInsights />

        {/* Easter eggs unlocked! Try: Ctrl+Shift+M (matrix mode), Ctrl+Shift+S (stock crash), type "cheat", visit at midnight, or find more... */}
      </body>
    </html>
  )
}
