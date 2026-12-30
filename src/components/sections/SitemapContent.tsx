'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'

const siteStructure = [
  {
    title: 'Home',
    href: '/',
    description: 'Introduction, about me and my work',
  },
  {
    title: 'About',
    href: '/#about',
    description: 'Who I am and what I care about',
  },
  {
    title: 'Work',
    href: '/#work',
    description: 'Projects, with links to the code',
  },
  {
    title: 'Loophole Finder',
    href: '/loophole-finder',
    description: 'My research project: the problem, the method, the results and what failed',
  },
  {
    title: 'Self-Healing NCA',
    href: '/self-healing-nca',
    description: 'A model that grows a flower and repairs it, and my experiment on training with damage',
  },
  {
    title: 'Emergent Babel',
    href: '/emergent-babel',
    description: 'Two bots invent a language, and what happens when the rules are broken',
  },
  {
    title: 'Grokking Efficiency',
    href: '/grokking-efficiency',
    description: 'Rebuilding a study of memorising, understanding and training cost',
  },
  {
    title: 'Catch the Faker',
    href: '/catch-the-faker',
    description: 'Can you tell when a small AI is failing a test on purpose?',
  },
  {
    title: 'Argue Back',
    href: '/argue-back',
    description: 'A Chrome extension that takes AI answers apart',
  },
  {
    title: 'Cooperation Arena',
    href: '/cooperation-arena',
    description: 'When cooperation survives, and my replication of an ICML 2025 experiment',
  },
  {
    title: '1NE Level Up',
    href: '/one-level-up',
    description: 'A website and self-assessment for a coaching practice',
  },
  {
    title: 'Open source',
    href: '/#open-source',
    description: 'My code changes accepted into other people’s projects',
  },
  {
    title: 'Eight fares before dark',
    href: '/journey/drive',
    description: 'A taxi game set in Mumbai',
  },
  {
    title: 'Seven cars, one Grand Prix',
    href: '/journey/train',
    description: 'Race seven AI drivers that learned by crashing',
  },
  {
    title: 'Fool the AI',
    href: '/journey/draw',
    description: 'Draw something and watch a model I trained guess it',
  },
  {
    title: 'Contact',
    href: '/#contact',
    description: 'Email me or book a call',
  },
]

export default function SitemapContent() {
  return (
    <div className="mx-auto max-w-4xl">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <h1 className="font-display text-4xl font-normal tracking-[-0.06em] md:text-5xl">
          Sitemap
        </h1>
        <p className="mt-3 text-neutral-400">
          Every page on this site. Jump to any of them.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="mt-12 space-y-8"
      >
        {siteStructure.map((section, idx) => (
          <div key={idx} className="space-y-3">
            <Link
              href={section.href}
              className="group inline-flex items-center gap-2 text-xl font-display font-normal hover:text-accent transition-colors"
            >
              <span>{section.title}</span>
              <span className="text-neutral-400 group-hover:text-accent/60 transition-colors">
                →
              </span>
            </Link>
            {section.description && (
              <p className="text-sm text-neutral-400">{section.description}</p>
            )}
          </div>
        ))}
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="mt-16 border-t border-neutral-800 pt-8"
      >
        <p className="text-sm text-neutral-400">
          XML sitemap available at{' '}
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:underline"
          >
            /sitemap.xml
          </a>{' '}
          for search engines.
        </p>
      </motion.div>
    </div>
  )
}
