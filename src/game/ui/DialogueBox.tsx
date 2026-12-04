'use client';

interface DialogueBoxProps {
  name: string;
  caption: string;
  portrait: string;
  text: string;
  typed: number;
  lastLine: boolean;
  routeLabel?: string;
  onRoute?: () => void;
  onAdvance: () => void;
}

export function DialogueBox({
  name,
  caption,
  portrait,
  text,
  typed,
  lastLine,
  routeLabel,
  onRoute,
  onAdvance,
}: DialogueBoxProps) {
  const complete = typed >= text.length;
  return (
    <div className="dialogue" role="dialog" aria-label={`${name} says`} aria-live="polite">
      <div className="dialogue-portrait">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={portrait} alt="" width={96} height={96} />
        <span className="dialogue-name">{name}</span>
      </div>
      <div className="dialogue-body">
        <p className="dialogue-caption">{caption}</p>
        <p className="dialogue-text">
          <span className="sr-only">{text}</span>
          <span aria-hidden="true">{text.slice(0, typed)}</span>
        </p>
        <div className="dialogue-actions">
          {complete && lastLine && routeLabel && onRoute && (
            <button type="button" className="pixel-button" onClick={onRoute}>
              {routeLabel}
            </button>
          )}
          <button type="button" className="dialogue-next" onClick={onAdvance} autoFocus>
            <span>{complete ? (lastLine ? 'Close' : 'Next') : 'Skip'}</span>
            <span className="dialogue-arrow" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
