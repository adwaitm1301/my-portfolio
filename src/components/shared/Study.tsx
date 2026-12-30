import type { Metadata } from 'next'
import '@/styles/home.css'
import '@/styles/study.css'

export function studyMeta(title: string, path: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, images: '/opengraph-image.jpg' },
  }
}

interface LinkTo {
  label: string
  href: string
}

/** The first link is the dark button, the rest are light. */
export function StudyLinks({ links }: { links: LinkTo[] }) {
  return (
    <div className="h-row">
      {links.map((l, i) => (
        <a
          key={l.href}
          className={`h-btn ${i ? 'h-btn-paper' : 'h-btn-ink'}`}
          href={l.href}
          {...(l.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          {l.label}
        </a>
      ))}
    </div>
  )
}

/** A project page: what it is beside its demo, then the sections. */
export function Study({ title, intro, color, links, demo, children }: {
  title: string
  intro: string
  color: string
  links?: LinkTo[]
  demo: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <article className="s-page" style={{ background: color }}>
      <header className="s-split">
        <div>
          <h1 className="h-title font-display">{title}</h1>
          <p>{intro}</p>
          {links && <StudyLinks links={links} />}
        </div>
        <div className="s-demo">{demo}</div>
      </header>
      {children}
    </article>
  )
}

/** Rows start with their name, and an optional small note under it. */
export function StudyTable({ head, rows }: { head: string[]; rows: { name: string; note?: string; cells: string[] }[] }) {
  return (
    <div className="s-table">
      <table style={{ minWidth: 0 }}>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name + r.note}>
              <th scope="row">
                {r.name} {r.note && <small>{r.note}</small>}
              </th>
              {r.cells.map((c, i) => (
                <td key={i}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
