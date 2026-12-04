import { Metadata } from 'next';
import { site, skillGroups } from '@/data/portfolio';
import Link from 'next/link';
import { ArrowLeft, Zap, Code2, Server, Languages, Wrench, Bot, Cpu } from 'lucide-react';

export const metadata: Metadata = {
  title: `Skills | ${site.title}`,
  description: 'Tools and topics Dhyan Ajay is exploring — frontend, backend, AI, and embedded systems.',
};

const skillIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  Frontend: Code2,
  Backend: Server,
  Languages: Languages,
  Tools: Wrench,
  AI: Bot,
  'Embedded Systems': Cpu,
  Learning: Zap,
};

export default function LibraryPage() {
  return (
    <div className="building-page library-page">
      <header className="building-header">
        <Link href="/" className="back-link" aria-label="Return to town">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Return to Town
        </Link>
        <div className="building-title">
          <h1>Library</h1>
          <p className="building-subtitle">Learning & Tools</p>
        </div>
      </header>
      <div className="building-banner" role="img" aria-label="Pixel-art interior of the library" style={{ backgroundImage: "url(/game/interiors/library.webp)" }} />


      <main className="building-content">
        <section className="exhibit exhibit-skills">
          <div className="skills-grid">
            {skillGroups.map((group) => {
              const Icon = skillIcons[group.label] || Zap;
              return (
                <article key={group.label} className="skill-category">
                  <header className="skill-header">
                    <Icon className="size-5" aria-hidden="true" />
                    <h3>{group.label}</h3>
                  </header>
                  <ul className="skill-list">
                    {group.items.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="building-footer">
        <p>© {new Date().getFullYear()} {site.title}</p>
      </footer>
    </div>
  );
}