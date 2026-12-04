'use client';

import { useCallback, useRef, useState } from 'react';

interface TouchControlsProps {
  onAxis: (x: number, y: number) => void;
  onInteract: () => void;
  interactLabel: string;
}

const RADIUS = 52;

export function TouchControls({ onAxis, onInteract, interactLabel }: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const update = useCallback(
    (clientX: number, clientY: number) => {
      const el = padRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      let dx = clientX - (rect.left + rect.width / 2);
      let dy = clientY - (rect.top + rect.height / 2);
      const len = Math.hypot(dx, dy);
      if (len > RADIUS) {
        dx = (dx / len) * RADIUS;
        dy = (dy / len) * RADIUS;
      }
      setKnob({ x: dx, y: dy });
      onAxis(dx / RADIUS, dy / RADIUS);
    },
    [onAxis],
  );

  const release = useCallback(() => {
    setKnob({ x: 0, y: 0 });
    onAxis(0, 0);
  }, [onAxis]);

  return (
    <div className="touch-controls">
      <div
        ref={padRef}
        className="touch-pad"
        role="group"
        aria-label="Movement pad"
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          update(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) update(e.clientX, e.clientY);
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
      >
        <span className="touch-arrow touch-up" aria-hidden="true" />
        <span className="touch-arrow touch-down" aria-hidden="true" />
        <span className="touch-arrow touch-left" aria-hidden="true" />
        <span className="touch-arrow touch-right" aria-hidden="true" />
        <span className="touch-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
      </div>
      <button
        type="button"
        className="touch-action"
        aria-label={interactLabel}
        onPointerDown={(e) => {
          e.preventDefault();
          onInteract();
        }}
      >
        E
      </button>
    </div>
  );
}
