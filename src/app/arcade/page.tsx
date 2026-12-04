import { Metadata } from 'next';
import { site, profile, chess } from '@/data/portfolio';
import Link from 'next/link';
import { ArrowLeft, ChessRook, Trophy, Brain, Zap, Target, ExternalLink } from 'lucide-react';

export const metadata: Metadata = {
  title: `Hobbies & Interests | ${site.title}`,
  description: 'Dhyan Ajay\'s hobbies — chess, strategy, and continuous learning.',
};

export default function ArcadePage() {
  return (
    <div className="building-page arcade-page">
      <header className="building-header">
        <Link href="/" className="back-link" aria-label="Return to town">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Return to Town
        </Link>
        <div className="building-title">
          <h1>Chess Pavilion</h1>
          <p className="building-subtitle">Strategy & Play</p>
        </div>
      </header>
      <div className="building-banner" role="img" aria-label="Pixel-art interior of the arcade" style={{ backgroundImage: "url(/game/interiors/arcade.webp)" }} />


      <main className="building-content">
        <section className="exhibit exhibit-chess-main">
          <div className="chess-hero">
            <ChessRook className="size-16" aria-hidden="true" />
            <h2>Chess</h2>
            <p className="chess-rating">{profile.chessRating}</p>
            <p className="chess-platform">on {profile.chessPlatform}</p>
            <a
              href={profile.contact.chess}
              target="_blank"
              rel="noopener noreferrer"
              className="chess-profile-link"
            >
              View Profile <ExternalLink className="size-4" aria-hidden="true" />
            </a>
          </div>
        </section>

        <section className="exhibit exhibit-chess-lessons">
          <h2>Lessons from the Board</h2>
          <div className="lessons-grid">
            {(chess.lessons || [
              'Candidate moves first, code second.',
              'A blunder-check habit catches bugs before they become expensive.',
              'Long games teach patience with unclear positions and unclear products.',
              'Pattern recognition gets stronger when every decision has a post-mortem.',
            ]).map((lesson, i) => (
              <div key={i} className="lesson-card">
                <span className="lesson-number">{String(i + 1).padStart(2, '0')}</span>
                <p>{lesson}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="exhibit exhibit-interests">
          <h2>Other Interests</h2>
          <div className="interests-grid">
            <div className="interest-card">
              <Brain className="size-6" aria-hidden="true" />
              <h3>Systems Thinking</h3>
              <p>Reverse engineering, emulator architecture, asset pipelines</p>
            </div>
            <div className="interest-card">
              <Zap className="size-6" aria-hidden="true" />
              <h3>Building Products</h3>
              <p>Hirevoy, Zeno5 Emulator, Project Yukino</p>
            </div>
            <div className="interest-card">
              <Target className="size-6" aria-hidden="true" />
              <h3>Problem Solving</h3>
              <p>Staying with problems until results meet standards</p>
            </div>
            <div className="interest-card">
              <Trophy className="size-6" aria-hidden="true" />
              <h3>Competitive Learning</h3>
              <p>Tech fests, hackathons, continuous improvement</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="building-footer">
        <p>© {new Date().getFullYear()} {site.title}</p>
      </footer>
    </div>
  );
}