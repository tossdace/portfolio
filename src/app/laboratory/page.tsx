import { Metadata } from 'next';
import { site, projects } from '@/data/portfolio';
import Link from 'next/link';
import { ArrowLeft, Rocket, ExternalLink, GitBranch, Folder } from 'lucide-react';

export const metadata: Metadata = {
  title: `Projects | ${site.title}`,
  description: 'Explore Dhyan Ajay\'s projects — Zeno5 Emulator, Hirevoy, and more.',
};

export default function LaboratoryPage() {
  return (
    <div className="building-page laboratory-page">
      <header className="building-header">
        <Link href="/" className="back-link" aria-label="Return to town">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Return to Town
        </Link>
        <div className="building-title">
          <h1>Laboratory</h1>
          <p className="building-subtitle">Experiments & Builds</p>
        </div>
      </header>
      <div className="building-banner" role="img" aria-label="Pixel-art interior of the laboratory" style={{ backgroundImage: "url(/game/interiors/laboratory.webp)" }} />


      <main className="building-content">
        <section className="exhibit exhibit-projects">
          <div className="projects-grid">
            {projects.map((project) => (
              <article key={project.slug} className="project-card">
                <div className="project-image">
                  {project.image ? (
                    <img src={project.image} alt={`${project.title} preview`} loading="lazy" />
                  ) : (
                    <div className="project-placeholder" />
                  )}
                </div>
                <div className="project-info">
                  <span className="project-eyebrow">{project.eyebrow}</span>
                  <h3>{project.title}</h3>
                  <p className="project-summary">{project.summary}</p>
                  <div className="project-tags">
                    {project.techStack.slice(0, 4).map((tech, i) => (
                      <span key={i}>{tech}</span>
                    ))}
                  </div>
                  <div className="project-links">
                    <Link href={`/projects/${project.slug}`} className="project-link">
                      <Folder className="size-4" aria-hidden="true" />
                      Case Study
                    </Link>
                    {project.repo && (
                      <a href={project.repo} target="_blank" rel="noopener noreferrer" className="project-link">
                        <GitBranch className="size-4" aria-hidden="true" />
                        GitHub
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="building-footer">
        <p>© {new Date().getFullYear()} {site.title}</p>
      </footer>
    </div>
  );
}