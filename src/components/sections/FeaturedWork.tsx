import { projects } from '@/data/projects'
import ProjectCard from '@/components/cards/ProjectCard'
import Reveal from '@/components/shared/Reveal'

export default function FeaturedWork() {
  return (
    <section id="work" className="h-work">
      <h2 className="h-title font-display">Work</h2>
      <div className="h-grid">
        {projects.map((project, i) => (
          <Reveal key={project.id} y={24}>
            <ProjectCard project={project} lead={i === 0} />
          </Reveal>
        ))}
      </div>
    </section>
  )
}
