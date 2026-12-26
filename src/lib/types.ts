export interface Project {
  id: string
  title: string
  description: string
  /** Omit when there is no real screenshot; the card falls back to a typographic tile. */
  image?: string
  /** Omit when there is nothing left to visit. */
  link?: string
  tags: string[]
  /** Shown on the card, e.g. "Live", "In progress", "Discontinued". */
  status?: string
}

export interface Service {
  id: string
  title: string
  description: string
}

export interface BlogPost {
  id: string
  title: string
  excerpt: string
  date: string
  author: string
  image: string
  link: string
}

export interface Reading {
  id: string
  title: string
  author: string
  source: string
  insight: string
  category: 'research' | 'article' | 'paper'
  date: string
  link: string
}
