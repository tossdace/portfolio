'use client';

import { useEffect, useRef } from 'react';
import { Moon, Sun, X } from 'lucide-react';
import { contactActions } from '@/data/portfolio';
import { BUILDINGS, WORLD } from '@/game/config';
import { BuildingGlyph } from './icons';

interface TownMenuProps {
  visited: ReadonlySet<string>;
  currentId: string | null;
  night: boolean;
  onToggleNight: () => void;
  onNavigate: (id: string) => void;
  onClose: () => void;
}

export function TownMenu({ visited, currentId, night, onToggleNight, onNavigate, onClose }: TownMenuProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  const links = contactActions.filter((c) => c.href);

  return (
    <div className="town-menu-overlay" onClick={onClose}>
      <section
        className="town-menu"
        role="dialog"
        aria-modal="true"
        aria-labelledby="town-menu-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="town-menu-header">
          <h2 id="town-menu-title">Town Map</h2>
          <button ref={closeRef} type="button" className="icon-button" onClick={onClose} aria-label="Close town map">
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="town-menu-grid">
          <nav className="town-menu-list" aria-label="Portfolio destinations">
            {BUILDINGS.map((b) => (
              <button
                key={b.id}
                type="button"
                className={'town-menu-item' + (currentId === b.id ? ' is-current' : '')}
                onClick={() => onNavigate(b.id)}
              >
                <span className="town-menu-glyph">
                  <BuildingGlyph icon={b.icon} />
                </span>
                <span className="town-menu-text">
                  <strong>{b.name}</strong>
                  <small>{b.tagline}</small>
                </span>
                {visited.has(b.id) && <span className="town-menu-visited">Visited</span>}
              </button>
            ))}

            <div className="town-menu-links" aria-label="Quick links">
              {links.map((c) => (
                <a
                  key={c.label}
                  className="town-menu-link"
                  href={c.href}
                  target={c.href?.startsWith('http') ? '_blank' : undefined}
                  rel="noreferrer noopener"
                >
                  {c.label}
                </a>
              ))}
            </div>

            <button type="button" className="town-menu-item town-menu-time" onClick={onToggleNight}>
              <span className="town-menu-glyph">{night ? <Moon size={20} aria-hidden="true" /> : <Sun size={20} aria-hidden="true" />}</span>
              <span className="town-menu-text">
                <strong>{night ? 'Night' : 'Day'}</strong>
                <small>Tap to switch time of day</small>
              </span>
            </button>
          </nav>

          <div className="town-menu-map" role="group" aria-label="Map of the town">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/game/town.webp" alt="" draggable={false} width={WORLD.width} height={WORLD.height} />
            {BUILDINGS.map((b, i) => (
              <button
                key={b.id}
                type="button"
                className={'map-pin' + (currentId === b.id ? ' is-current' : '')}
                style={{ left: `${(b.door.x / WORLD.width) * 100}%`, top: `${(b.door.y / WORLD.height) * 100}%` }}
                onClick={() => onNavigate(b.id)}
                aria-label={`${b.name}: ${b.tagline}`}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
