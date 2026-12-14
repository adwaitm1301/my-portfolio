import Link from 'next/link'
import { Project } from '@/lib/types'

interface ProjectCardProps {
  project: Project
  index: number
}

export default function ProjectCard({ project, index }: ProjectCardProps) {
  const isExternal = project.link.startsWith('http')

  const body = (
    <>
      <div className="mb-3 flex items-baseline gap-3">
        <p className="font-display text-sm text-accent">
          [ {String(index + 1).padStart(2, '0')} ]
        </p>
        {project.status && (
          <span className="text-[11px] font-medium uppercase tracking-[0.15em] text-neutral-500">
            {project.status}
          </span>
        )}
      </div>

      <div className="overflow-hidden rounded-lg">
        {project.image ? (
          <img
            src={project.image}
            alt={project.title}
            className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        ) : (
          // No real screenshot for this one: a typographic tile beats a stock photo.
          <div
            className="flex aspect-[4/3] w-full items-end p-6 transition-colors duration-500 group-hover:border-accent/40"
            style={{
              background:
                'linear-gradient(135deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.015) 100%)',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <span className="font-display text-[clamp(28px,4vw,52px)] font-normal leading-[0.95] tracking-[-0.04em] text-neutral-700 transition-colors duration-500 group-hover:text-neutral-500">
              {project.title}
            </span>
          </div>
        )}
      </div>

      <h3 className="mt-4 inline-block font-display text-lg font-medium underline underline-offset-4 transition-colors group-hover:text-accent md:text-xl">
        {project.title}
      </h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-neutral-400">
        {project.description}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {project.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-full border border-neutral-800 px-2.5 py-1 text-[11px] text-neutral-500"
          >
            {tag}
          </span>
        ))}
      </div>
    </>
  )

  if (isExternal) {
    return (
      <a
        href={project.link}
        target="_blank"
        rel="noopener noreferrer"
        className="group block"
      >
        {body}
      </a>
    )
  }

  return (
    <Link href={project.link} className="group block">
      {body}
    </Link>
  )
}
