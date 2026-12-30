import type { MetadataRoute } from 'next'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.adwait.site'

export default function sitemap(): MetadataRoute.Sitemap {
  const projects = ['/loophole-finder', '/self-healing-nca', '/emergent-babel', '/grokking-efficiency', '/catch-the-faker', '/argue-back', '/cooperation-arena', '/one-level-up']
  return ['', ...projects, '/journey/drive', '/journey/train', '/journey/draw'].map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: path === '' ? 1 : 0.8,
  }))
}
