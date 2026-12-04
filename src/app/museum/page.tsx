import { Metadata } from 'next';
import { site, profile } from '@/data/portfolio';
import Link from 'next/link';
import { ArrowLeft, MapPin, Mail, GitBranch, Link as LinkIcon, ChessRook, Trophy, Code2, Briefcase, Brain, Award } from 'lucide-react';

export const metadata: Metadata = {
  title: `About Me | ${site.title}`,
  description: 'Learn more about Dhyan Ajay — AI student, founder, and builder.',
};

export default function MuseumPage() {
  return (
    <div className="building-page museum-page">
      <header className="building-header">
        <Link href="/" className="back-link" aria-label="Return to town">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Return to Town
        </Link>
        <div className="building-title">
          <h1>Museum</h1>
          <p className="building-subtitle">History & Identity</p>
        </div>
      </header>
      <div className="building-banner" role="img" aria-label="Pixel-art interior of the museum" style={{ backgroundImage: "url(/game/interiors/museum.webp)" }} />


      <main className="building-content">
        <section className="exhibit exhibit-profile">
          <h2>Profile</h2>
          <div className="profile-grid">
            <div className="profile-main">
              <h3>{profile.name}</h3>
              <p className="role">{profile.role}</p>
              <p className="headline">{profile.headline}</p>
              <p className="pitch">{profile.shortPitch}</p>
              <div className="profile-meta">
                <div className="meta-item">
                  <MapPin className="size-4" aria-hidden="true" />
                  <span>Kerala, India</span>
                </div>
                <div className="meta-item">
                  <Code2 className="size-4" aria-hidden="true" />
                  <span>Founder of {profile.founderOf}</span>
                </div>
                <div className="meta-item">
                  <Brain className="size-4" aria-hidden="true" />
                  <span>Building: {profile.currentProject}</span>
                </div>
                <div className="meta-item">
                  <Trophy className="size-4" aria-hidden="true" />
                  <span>Chess: {profile.chessRating}</span>
                </div>
              </div>
            </div>
            <div className="personality-traits">
              <h4>Traits</h4>
              <ul>
                {profile.personality.map((trait, i) => (
                  <li key={i}>{trait}</li>
                ))}
              </ul>
              <h4>Currently Learning</h4>
              <ul>
                {profile.currentLearning.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="exhibit exhibit-contact">
          <h2>Contact</h2>
          <div className="contact-grid">
            <a href={`mailto:${profile.contact.email}`} className="contact-card">
              <Mail className="size-5" aria-hidden="true" />
              <span>Email</span>
            </a>
            <a href={profile.contact.github} target="_blank" rel="noopener noreferrer" className="contact-card">
              <GitBranch className="size-5" aria-hidden="true" />
              <span>GitHub</span>
            </a>
            <a href={profile.contact.linkedin} target="_blank" rel="noopener noreferrer" className="contact-card">
              <LinkIcon className="size-5" aria-hidden="true" />
              <span>LinkedIn</span>
            </a>
            <a href={profile.contact.chess} target="_blank" rel="noopener noreferrer" className="contact-card">
              <ChessRook className="size-5" aria-hidden="true" />
              <span>Chess.com</span>
            </a>
          </div>
        </section>
      </main>

      <footer className="building-footer">
        <p>© {new Date().getFullYear()} {profile.name}</p>
      </footer>
    </div>
  );
}