import { projects } from '@/data/projects'
import ProjectCard from '@/components/cards/ProjectCard'
import Reveal from '@/components/shared/Reveal'

export default function FeaturedWork() {
  return (
    <section id="work" className="h-work">
      <h2 className="h-title font-display">Work</h2>
      <div className="h-grid">
        {/* the first card fills its row, and so does the last when it would sit alone */}
        {projects.map((project, i) => (
          <Reveal key={project.id} y={24}>
            <ProjectCard project={project} lead={i === 0 || (i === projects.length - 1 && i % 2 === 1)} />
          </Reveal>
        ))}
      </div>
    </section>
  )
}
