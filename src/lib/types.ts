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
