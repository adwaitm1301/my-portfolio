import { Project } from '@/lib/types'
import { ArenaDemo, ArgueDemo, LevelDemo, LoopholeDemo, YatraDemo } from './demos'

const LOOK: Record<string, { bg: string; demo: React.ReactNode }> = {
  'loophole-finder': { bg: '#78c5cf', demo: <LoopholeDemo /> },
  'argue-back': { bg: '#f3cd52', demo: <ArgueDemo /> },
  'cooperation-arena': { bg: '#c5d67c', demo: <ArenaDemo /> },
  'one-level-up': { bg: '#ffb040', demo: <LevelDemo /> },
  antaryatra: { bg: '#ff8d49', demo: <YatraDemo /> },
}

/** A colour field per project: what it does, running, above what it is. */
export default function ProjectCard({ project, lead = false }: { project: Project; lead?: boolean }) {
  const look = LOOK[project.id]
  return (
    <article className="h-card" data-lead={lead || undefined} style={{ background: look?.bg }}>
      <div className="h-demo">{look?.demo}</div>
      <div className="h-about">
        <h3 className="font-display">
          {project.link ? (
            <a href={project.link} className="h-btn-title" target="_blank" rel="noopener noreferrer">
              {project.title}
            </a>
          ) : (
            project.title
          )}
        </h3>
        <p>{project.description}</p>
        <p className="h-tags">
          {project.status && <b>{project.status}.</b>} {project.tags.join(', ')}
        </p>
      </div>
    </article>
  )
}
