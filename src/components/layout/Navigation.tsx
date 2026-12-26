'use client'

import { useState, useEffect } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { usePathname } from 'next/navigation'


export default function Navigation() {
  const pathname = usePathname()
  const [activeTab, setActiveTab] = useState('work')
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    if (pathname === '/') setActiveTab('work')
    else if (pathname.includes('/impact')) setActiveTab('impact')
  }, [pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const navItems = [
    { id: 'work', label: 'Work', href: '/#work' },
    { id: 'impact', label: 'Impact', href: '/impact' },
    { id: 'github', label: 'GitHub', href: 'https://github.com/adwaitm1301' },
    { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/adwaitm1301/' },
  ]

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        paddingTop: scrolled ? '16px' : '24px',
        paddingBottom: scrolled ? '12px' : '0px',
      }}
    >
      {/* Backdrop that appears on scroll */}
      <div
        className="absolute inset-0 transition-all duration-300"
        style={{
          background: scrolled
            ? 'rgba(22, 19, 28, 0.8)'
            : 'transparent',
          backdropFilter: scrolled ? 'blur(20px)' : 'none',
          WebkitBackdropFilter: scrolled ? 'blur(20px)' : 'none',
          borderBottom: scrolled ? '1px solid rgba(255,255,255,0.06)' : '1px solid transparent',
        }}
      />

      <div className="relative mx-auto px-5 md:px-10">
        <div className="flex items-center justify-end gap-4">
          {/* Floating Pill Navigation */}
          <motion.div
            className="relative flex max-w-full items-center overflow-x-auto rounded-full px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            style={{
              background: 'rgba(22,19,28,0.55)',
              border: '1px solid rgba(255,255,255,0.1)',
              boxShadow: '0 4px 24px rgba(0, 0, 0, 0.15), inset 0 1px 0 rgba(255,255,255,0.1)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
            }}
          >
            {/* Navigation items */}
            <div className="relative flex items-center gap-0.5">
              {navItems.map((item) => (
                <motion.a
                  key={item.id}
                  href={item.href}
                  onMouseEnter={() => setActiveTab(item.id)}
                  className={`relative shrink-0 rounded-full px-2.5 py-1.5 text-[15px] font-semibold transition-colors md:px-4 ${
                    activeTab === item.id
                      ? 'bg-[#fff5e2] !text-[#16131c]'
                      : 'text-[#fff5e2] hover:text-white'
                  }`}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {item.label}
                </motion.a>
              ))}
            </div>
          </motion.div>

          {/* Command palette hint chip */}
          <motion.button
            onClick={() => window.dispatchEvent(new CustomEvent('open-command-palette'))}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            title="Open quick search"
            className="hidden md:flex items-center gap-2 rounded-full px-3.5 py-2 text-[15px] font-medium text-[#fff5e2] transition-colors"
            style={{
              background: 'rgba(22,19,28,0.55)',
              border: '1px solid rgba(255,255,255,0.1)',
              boxShadow: '0 4px 24px rgba(0, 0, 0, 0.15), inset 0 1px 0 rgba(255,255,255,0.1)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
            }}
          >
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <span>Search</span>
            <kbd className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-neutral-400">
              Ctrl K
            </kbd>
          </motion.button>
        </div>
      </div>
    </nav>
  )
}
