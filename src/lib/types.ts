export interface Project {
  id: string
  title: string
  description: string
  /** Omit when there is no real screenshot; the card falls back to a typographic tile. */
  image?: string
  /** Omit when there is nothing left to visit. */
  link?: string
  /** A page on this site that explains it. The card opens this instead of the link. */
  page?: string
  tags: string[]
  /** Shown on the card, e.g. "Live", "In progress", "Discontinued". */
  status?: string
}
