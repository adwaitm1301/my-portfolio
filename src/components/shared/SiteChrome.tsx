'use client'

import { usePathname } from 'next/navigation'

/** Site-wide furniture (nav, footer, cursor) that the full-screen journey does without. */
export default function SiteChrome({ children }: { children: React.ReactNode }) {
  return usePathname().startsWith('/journey') ? null : <>{children}</>
}
