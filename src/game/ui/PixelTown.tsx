'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { usePixelTown } from '@/game/hooks/usePixelTown';
import { BUILDINGS } from '@/game/types';

export default function PixelTown() {
  const router = useRouter();
  const navigate = useCallback((route: string) => router.push(route), [router]);

  const {
    canvasRef,
    currentBuilding,
    isMobile,
    menuOpen,
    setMenuOpen,
    setDirection,
    setInteractPressed,
    handleCanvasClick,
  } = usePixelTown(navigate);

  const directionButton = (direction: 'up' | 'down' | 'left' | 'right', label: string, symbol: string) => (
    <button
      type="button"
      className={'pad-button pad-' + direction}
      aria-label={label}
      onPointerDown={(event) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        setDirection(direction, true);
      }}
      onPointerUp={() => setDirection(direction, false)}
      onPointerCancel={() => setDirection(direction, false)}
      onLostPointerCapture={() => setDirection(direction, false)}
    >
      {symbol}
    </button>
  );

  return (
    <main className="pixel-town-page">
      <div className="pixel-town-container">
        <canvas
          ref={canvasRef}
          className="pixel-town-canvas"
          onClick={(event) => handleCanvasClick(event.clientX, event.clientY)}
          onContextMenu={(event) => event.preventDefault()}
          tabIndex={0}
          aria-label="Dhyan Ajay's Town. Select a building or use the keyboard to explore."
        />

        <div className="town-title-mark" aria-hidden="true">
          <span className="town-title-name">Dhyan Ajay&apos;s Town</span>
          <span className="town-title-subtitle">Portfolio map</span>
        </div>

        <button
          type="button"
          className="town-menu-trigger"
          onClick={() => setMenuOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
        >
          Town directory <span aria-hidden="true">Esc</span>
        </button>

        {isMobile && (
          <div className="mobile-controls" aria-label="Movement controls">
            <div className="direction-pad">
              {directionButton('up', 'Move up', '▲')}
              {directionButton('left', 'Move left', '◀')}
              {directionButton('down', 'Move down', '▼')}
              {directionButton('right', 'Move right', '▶')}
            </div>
            <button
              type="button"
              className="touch-interact-btn"
              onPointerDown={(event) => {
                event.preventDefault();
                event.currentTarget.setPointerCapture(event.pointerId);
                setInteractPressed(true);
              }}
              onPointerUp={() => setInteractPressed(false)}
              onPointerCancel={() => setInteractPressed(false)}
              onLostPointerCapture={() => setInteractPressed(false)}
              aria-label={currentBuilding ? 'Enter ' + currentBuilding.name : 'Interact with nearby building'}
            >
              E
            </button>
          </div>
        )}

        {!isMobile && (
          <div className="desktop-hints" aria-label="Keyboard controls">
            <kbd>WASD</kbd> / <kbd>Arrows</kbd> Move
            <span className="hint-separator">·</span>
            <kbd>E</kbd> / <kbd>Enter</kbd> Interact
            <span className="hint-separator">·</span>
            <kbd>Esc</kbd> Directory
          </div>
        )}

        {currentBuilding && !menuOpen && (
          <div className="building-name-toast" aria-live="polite">
            <span>{currentBuilding.name}</span>
            <span className="building-enter-hint">{isMobile ? 'Press E' : 'Press E to enter'}</span>
          </div>
        )}

        {menuOpen && (
          <div className="town-menu-overlay" onClick={() => setMenuOpen(false)}>
            <section
              className="town-menu"
              role="dialog"
              aria-modal="true"
              aria-labelledby="town-menu-title"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="town-menu-heading">
                <div>
                  <h2 id="town-menu-title">Town directory</h2>
                  <p className="menu-subtitle">Choose a destination</p>
                </div>
                <button
                  type="button"
                  className="menu-close-icon"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close town directory"
                >
                  ×
                </button>
              </div>

              <nav className="menu-nav" aria-label="Portfolio destinations">
                {BUILDINGS.map((building) => (
                  <button
                    type="button"
                    key={building.id}
                    className={'menu-nav-item' + (currentBuilding?.id === building.id ? ' current' : '')}
                    onClick={() => navigate(building.route)}
                  >
                    <span className="menu-building-name">{building.name}</span>
                    <span className="menu-building-desc">{getBuildingDescription(building.id)}</span>
                    <span className="menu-item-arrow" aria-hidden="true">↗</span>
                  </button>
                ))}
              </nav>

              <p className="menu-footnote">You can also select a building on the map.</p>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}

function getBuildingDescription(buildingId: string): string {
  const descriptions: Record<string, string> = {
    museum: 'About',
    laboratory: 'Projects',
    library: 'Skills and learning',
    'town-hall': 'Education and achievements',
    'post-office': 'Contact and resume',
    'chess-pavilion': 'Chess and interests',
  };
  return descriptions[buildingId] ?? '';
}
