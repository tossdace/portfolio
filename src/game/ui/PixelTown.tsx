'use client';

import { useCallback } from 'react';
import { usePixelTown } from '@/game/hooks/usePixelTown';
import { BUILDINGS } from '@/game/types';
import { useRouter } from 'next/navigation';

export default function PixelTown() {
  const router = useRouter();

  const handleNavigate = useCallback((route: string) => {
    router.push(route);
  }, [router]);

  const {
    canvasRef,
    currentBuilding,
    showInteractionPrompt,
    isMobile,
    touchJoystick,
    menuOpen,
    setMenuOpen,
  } = usePixelTown(handleNavigate);

  // Handle click on canvas for building interaction
  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (menuOpen) return;
    if (currentBuilding) {
      handleNavigate(currentBuilding.route);
    }
  }, [currentBuilding, handleNavigate, menuOpen]);

  return (
    <div className="pixel-town-container">
      <canvas
        ref={canvasRef}
        className="pixel-town-canvas"
        onClick={handleCanvasClick}
        tabIndex={0}
        aria-label="Dhyan Ajay's Town - Explorable pixel art map"
      />

      {/* Mobile touch controls */}
      {isMobile && (
        <div className="mobile-controls" aria-label="Touch controls">
          <div
            className="touch-joystick"
            style={{
              transform: `translate(${touchJoystick.x * 30}px, ${touchJoystick.y * 30}px)`,
            }}
            aria-hidden="true"
          >
            <div className="joystick-base" />
            <div className="joystick-stick" />
          </div>
          <button
            className="touch-interact-btn"
            onTouchStart={(e) => {
              e.preventDefault();
              // The touch interaction is handled by the input system
            }}
            onClick={() => {
              if (currentBuilding) handleNavigate(currentBuilding.route);
            }}
            aria-label="Interact with building"
            disabled={!currentBuilding}
          >
            E
          </button>
        </div>
      )}

      {/* Town Menu */}
      {menuOpen && (
        <div className="town-menu-overlay" onClick={() => setMenuOpen(false)}>
          <div className="town-menu" onClick={(e) => e.stopPropagation()}>
            <h2>Dhyan Ajay&apos;s Town</h2>
            <p className="menu-subtitle">Navigate directly</p>
            <nav className="menu-nav">
              {BUILDINGS.map(building => (
                <button
                  key={building.id}
                  className={`menu-nav-item ${currentBuilding?.id === building.id ? 'current' : ''}`}
                  onClick={() => handleNavigate(building.route)}
                >
                  <span className="menu-building-name">{building.name}</span>
                  <span className="menu-building-desc">{getBuildingDescription(building.id)}</span>
                </button>
              ))}
            </nav>
            <button className="menu-close" onClick={() => setMenuOpen(false)}>
              Close (Esc)
            </button>
          </div>
        </div>
      )}

      {/* Interaction hint for desktop */}
      {!isMobile && !menuOpen && (
        <div className="desktop-hints">
          <kbd>WASD</kbd> / <kbd>Arrows</kbd> Move &nbsp;
          <kbd>E</kbd> / <kbd>Enter</kbd> Interact &nbsp;
          <kbd>Esc</kbd> Menu
        </div>
      )}

      {/* Building name display when nearby */}
      {currentBuilding && !menuOpen && !isMobile && (
        <div className="building-name-toast">
          {currentBuilding.name}
        </div>
      )}
    </div>
  );
}

function getBuildingDescription(buildingId: string): string {
  const descriptions: Record<string, string> = {
    museum: 'About Me — History & identity',
    laboratory: 'Projects — Experiments & builds',
    library: 'Skills — Learning & tools',
    'town-hall': 'Town Hall — Education & achievements',
    'post-office': 'Post Office — Contact & resume',
    'chess-pavilion': 'Chess Pavilion — Hobbies & strategy',
  };
  return descriptions[buildingId] || '';
}