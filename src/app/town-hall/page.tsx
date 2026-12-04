import { Metadata } from 'next';
import { site, timeline, achievements, profile, chess } from '@/data/portfolio';
import Link from 'next/link';
import { ArrowLeft, Award, GraduationCap, Trophy, Briefcase, Calendar } from 'lucide-react';

export const metadata: Metadata = {
  title: `Education & Achievements | ${site.title}`,
  description: 'Dhyan Ajay\'s education timeline, achievements, and milestones.',
};

export default function TownHallPage() {
  return (
    <div className="building-page town-hall-page">
      <header className="building-header">
        <Link href="/" className="back-link" aria-label="Return to town">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Return to Town
        </Link>
        <div className="building-title">
          <h1>Town Hall</h1>
          <p className="building-subtitle">Education & Achievements</p>
        </div>
      </header>
      <div className="building-banner" role="img" aria-label="Pixel-art interior of the town hall" style={{ backgroundImage: "url(/game/interiors/town-hall.webp)" }} />


      <main className="building-content">
        <section className="exhibit exhibit-timeline">
          <h2>Timeline</h2>
          <div className="timeline">
            {timeline.map((item, index) => (
              <div key={index} className="timeline-item">
                <div className="timeline-marker">
                  <span className="timeline-year">{item.year}</span>
                </div>
                <div className="timeline-content">
                  <div className="timeline-header">
                    <span className="timeline-type">{item.type}</span>
                    <h3>{item.title}</h3>
                  </div>
                  <p>{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="exhibit exhibit-achievements">
          <h2>Achievements</h2>
          <div className="achievements-grid">
            {achievements.map((achievement, index) => (
              <div key={index} className="achievement-card">
                <div className="achievement-icon">
                  {achievement.rarity === 'Gold' && <Award className="size-6" aria-hidden="true" />}
                  {achievement.rarity === 'Bronze' && <Trophy className="size-6" aria-hidden="true" />}
                  {achievement.rarity === 'Strategist' && <Trophy className="size-6" aria-hidden="true" />}
                  {achievement.rarity === 'Builder' && <Briefcase className="size-6" aria-hidden="true" />}
                </div>
                <h3>{achievement.title}</h3>
                <p className="achievement-context">{achievement.context}</p>
                <p className="achievement-year">{achievement.year}</p>
                <span className="achievement-rarity">{achievement.rarity}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="exhibit exhibit-chess">
          <h2>Chess</h2>
          <div className="chess-stats">
            <div className="chess-stat">
              <span className="chess-value">{profile.chessRating.split(' ')[0]}</span>
              <span className="chess-label">Elo Rating</span>
            </div>
            <div className="chess-stat">
              <span className="chess-value">{profile.chessPlatform}</span>
              <span className="chess-label">Platform</span>
            </div>
          </div>
          <div className="chess-lessons">
            <h3>Lessons from the Board</h3>
            <ul>
              {chess.lessons?.map((lesson, i) => (
                <li key={i}>{lesson}</li>
              )) || (
                <>
                  <li>Candidate moves first, code second.</li>
                  <li>A blunder-check habit catches bugs before they become expensive.</li>
                  <li>Long games teach patience with unclear positions and unclear products.</li>
                  <li>Pattern recognition gets stronger when every decision has a post-mortem.</li>
                </>
              )}
            </ul>
          </div>
        </section>
      </main>

      <footer className="building-footer">
        <p>© {new Date().getFullYear()} {site.title}</p>
      </footer>
    </div>
  );
}