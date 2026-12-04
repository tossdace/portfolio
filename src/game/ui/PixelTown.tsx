'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Map as MapIcon, Moon, Sun } from 'lucide-react';
import { loadAssets } from '@/game/assets';
import { BUILDINGS, NPCS, type NpcDef } from '@/game/config';
import { TownEngine, type GameAction, type Target } from '@/game/engine';
import { DialogueBox } from './DialogueBox';
import { TouchControls } from './TouchControls';
import { TownMenu } from './TownMenu';
import { BuildingGlyph } from './icons';

const VISITED_KEY = 'dhyan-town-visited';
const RETURN_KEY = 'dhyan-town-return';
const WELCOME_KEY = 'dhyan-town-welcomed';

interface Dialogue {
  speakerId: string;
  name: string;
  caption: string;
  lines: string[];
  index: number;
  route?: string;
  routeLabel?: string;
  buildingId?: string;
}

const WELCOME: Dialogue = {
  speakerId: 'dhyan',
  name: 'Dhyan',
  caption: 'Welcome',
  lines: ['Welcome to my Town!', 'Explore the buildings to know more about me, my work and my interests.'],
  index: 0,
};

function readVisited(): Set<string> {
  try {
    const raw = window.localStorage.getItem(VISITED_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []);
  } catch {
    return new Set();
  }
}

function writeVisited(set: ReadonlySet<string>): void {
  try {
    window.localStorage.setItem(VISITED_KEY, JSON.stringify([...set]));
  } catch {
    // Storage can be unavailable (private mode); progress is a nicety only.
  }
}

function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mq = window.matchMedia(query);
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

function npcDialogue(npc: NpcDef): Dialogue {
  return {
    speakerId: npc.id,
    name: npc.name,
    caption: npc.area,
    lines: npc.lines,
    index: 0,
    route: npc.route,
    routeLabel: npc.routeLabel,
    buildingId: BUILDINGS.find((b) => b.route === npc.route)?.id,
  };
}

function formatClock(now: Date): { date: string; time: string } {
  return {
    date: now.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' }),
    time: now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
  };
}

export default function PixelTown() {
  const router = useRouter();
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const touch = useMediaQuery('(pointer: coarse)');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<TownEngine | null>(null);
  const actionRef = useRef<(action: GameAction) => void>(() => undefined);
  const clickRef = useRef<(id: string) => void>(() => undefined);
  const nightRef = useRef(false);

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [progress, setProgress] = useState(0);
  const [target, setTarget] = useState<Target>(null);
  const [dialogue, setDialogue] = useState<Dialogue | null>(null);
  const [typed, setTyped] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [night, setNight] = useState(() =>
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('time') === 'night' : false,
  );
  const [visited, setVisited] = useState<Set<string>>(() => (typeof window !== 'undefined' ? readVisited() : new Set()));
  const [now, setNow] = useState<Date | null>(null);

  const currentLine = dialogue ? dialogue.lines[dialogue.index] : '';

  const openDialogue = useCallback(
    (d: Dialogue) => {
      setDialogue(d);
      setTyped(reducedMotion ? d.lines[0].length : 0);
    },
    [reducedMotion],
  );

  const navigateTo = useCallback(
    (id: string) => {
      const building = BUILDINGS.find((b) => b.id === id);
      if (!building) return;
      const next = new Set(visited);
      next.add(id);
      setVisited(next);
      writeVisited(next);
      try {
        window.sessionStorage.setItem(RETURN_KEY, id);
      } catch {
        // ignore
      }
      setMenuOpen(false);
      setDialogue(null);
      router.push(building.route);
    },
    [router, visited],
  );

  const advanceDialogue = useCallback(() => {
    if (!dialogue) return;
    if (typed < currentLine.length) {
      setTyped(currentLine.length);
      return;
    }
    if (dialogue.index < dialogue.lines.length - 1) {
      const nextIndex = dialogue.index + 1;
      setDialogue({ ...dialogue, index: nextIndex });
      setTyped(reducedMotion ? dialogue.lines[nextIndex].length : 0);
    } else {
      setDialogue(null);
    }
  }, [dialogue, typed, currentLine, reducedMotion]);

  const handleAction = useCallback(
    (action: GameAction) => {
      if (action === 'escape') {
        if (dialogue) setDialogue(null);
        else setMenuOpen((open) => !open);
        return;
      }
      if (menuOpen) return;
      if (dialogue) {
        advanceDialogue();
        return;
      }
      const t = engineRef.current?.getTarget();
      if (!t) return;
      if (t.kind === 'building') {
        if (action === 'interact') navigateTo(t.id);
        return;
      }
      const npc = NPCS.find((n) => n.id === t.id);
      if (npc) openDialogue(npcDialogue(npc));
    },
    [advanceDialogue, dialogue, menuOpen, navigateTo, openDialogue],
  );

  // Keep the engine's callbacks pointed at the latest handlers.
  useEffect(() => {
    actionRef.current = handleAction;
    clickRef.current = navigateTo;
    nightRef.current = night;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let engine: TownEngine | null = null;
    let observer: ResizeObserver | null = null;

    const fontReady = document.fonts
      ? document.fonts.load('600 16px PixelUI').catch(() => undefined)
      : Promise.resolve(undefined);

    Promise.all([loadAssets((ratio) => !cancelled && setProgress(ratio)), fontReady])
      .then(([assets]) => {
        if (cancelled) return;
        engine = new TownEngine(
          canvas,
          assets,
          {
            onTarget: (t) => setTarget(t),
            onAction: (a) => actionRef.current(a),
            onBuildingClick: (id) => clickRef.current(id),
          },
          { reducedMotion, night: nightRef.current, touch },
        );

        let returnId: string | null = null;
        let welcomed = false;
        try {
          returnId = window.sessionStorage.getItem(RETURN_KEY);
          window.sessionStorage.removeItem(RETURN_KEY);
          welcomed = window.sessionStorage.getItem(WELCOME_KEY) === '1';
          window.sessionStorage.setItem(WELCOME_KEY, '1');
        } catch {
          // ignore
        }
        const home = BUILDINGS.find((b) => b.id === returnId);
        if (home) engine.teleport(home.trigger.x + home.trigger.w / 2, home.trigger.y + home.trigger.h - 8);

        engineRef.current = engine;
        engine.start();
        observer = new ResizeObserver(() => engine?.resize());
        observer.observe(canvas);
        setStatus('ready');
        if (!welcomed && !home) {
          setDialogue(WELCOME);
          setTyped(reducedMotion ? WELCOME.lines[0].length : 0);
        }
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });

    return () => {
      cancelled = true;
      observer?.disconnect();
      engine?.stop();
      engineRef.current = null;
    };
  }, [reducedMotion, touch]);

  useEffect(() => {
    engineRef.current?.setFrozen(dialogue !== null || menuOpen);
  }, [dialogue, menuOpen, status]);

  useEffect(() => {
    engineRef.current?.setNight(night);
  }, [night, status]);

  // Typewriter effect for dialogue lines.
  useEffect(() => {
    if (!dialogue || reducedMotion) return;
    const length = currentLine.length;
    const id = window.setInterval(() => {
      setTyped((t) => {
        if (t >= length) {
          window.clearInterval(id);
          return t;
        }
        return t + 1;
      });
    }, 26);
    return () => window.clearInterval(id);
  }, [dialogue, currentLine, reducedMotion]);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 30000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);

  const targetBuilding = target?.kind === 'building' ? BUILDINGS.find((b) => b.id === target.id) : undefined;
  const targetNpc = target?.kind === 'npc' ? NPCS.find((n) => n.id === target.id) : undefined;
  const clock = now ? formatClock(now) : null;
  const liveMessage = targetBuilding
    ? `Press E to enter ${targetBuilding.name}`
    : targetNpc
      ? `Press ${touch ? 'E' : 'F'} to talk to ${targetNpc.name}`
      : '';
  const interactLabel = targetBuilding
    ? `Enter ${targetBuilding.name}`
    : targetNpc
      ? `Talk to ${targetNpc.name}`
      : 'Interact';
  const dialogueRoute = dialogue?.route;
  const dialogueBuilding = dialogue?.buildingId;

  return (
    <main className="pixel-town-page">
      <canvas
        ref={canvasRef}
        className="pixel-town-canvas"
        tabIndex={0}
        role="application"
        aria-label="Dhyan Ajay's Town. Walk with WASD or the arrow keys, press E to enter a building and F to talk. The same sections are listed as links below the map."
        onContextMenu={(e) => e.preventDefault()}
      />

      {status === 'loading' && (
        <div className="town-loading" role="status">
          <p className="town-loading-title">Dhyan Ajay&apos;s Town</p>
          <div className="town-loading-bar" aria-hidden="true">
            <span style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <p className="town-loading-sub">Loading the town…</p>
        </div>
      )}

      {status === 'error' && (
        <div className="town-loading" role="alert">
          <p className="town-loading-title">The town map could not load</p>
          <p className="town-loading-sub">You can still visit every section:</p>
          <ul className="town-fallback-list">
            {BUILDINGS.map((b) => (
              <li key={b.id}>
                <Link href={b.route}>
                  {b.name} — {b.tagline}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {status === 'ready' && (
        <>
          <header className="town-hud">
            <div className="hud-badge">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="hud-avatar" src="/game/portraits/dhyan.png" alt="" width={48} height={48} />
              <div className="hud-title">
                <strong>Dhyan Ajay&apos;s Town</strong>
                <span>
                  Explored {visited.size}/{BUILDINGS.length}
                </span>
              </div>
            </div>
            <div className="hud-right">
              {clock && (
                <div className="hud-clock" aria-label={`${clock.date}, ${clock.time}`}>
                  {night ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
                  <span>
                    {clock.date}
                    <br />
                    {clock.time}
                  </span>
                </div>
              )}
              <button type="button" className="pixel-button hud-menu" onClick={() => setMenuOpen(true)} aria-haspopup="dialog">
                <MapIcon size={16} aria-hidden="true" />
                <span>Town Map</span>
                {!touch && <kbd>Esc</kbd>}
              </button>
            </div>
          </header>

          {!touch && !dialogue && (
            <div className="controls-hint" aria-hidden="true">
              <span>
                <kbd>W</kbd>
                <kbd>A</kbd>
                <kbd>S</kbd>
                <kbd>D</kbd> Move
              </span>
              <span>
                <kbd>E</kbd> Enter
              </span>
              <span>
                <kbd>F</kbd> Talk
              </span>
              <span>
                <kbd>Shift</kbd> Run
              </span>
            </div>
          )}

          {touch && !dialogue && !menuOpen && (
            <TouchControls
              onAxis={(x, y) => engineRef.current?.setAxis(x, y)}
              onInteract={() => handleAction('interact')}
              interactLabel={interactLabel}
            />
          )}

          {touch && targetBuilding && !dialogue && !menuOpen && (
            <div className="touch-card" aria-hidden="true">
              <BuildingGlyph icon={targetBuilding.icon} />
              <span>
                {targetBuilding.name}
                <small>{targetBuilding.tagline}</small>
              </span>
            </div>
          )}

          {dialogue && (
            <DialogueBox
              name={dialogue.name}
              caption={dialogue.caption}
              portrait={`/game/portraits/${dialogue.speakerId}.png`}
              text={currentLine}
              typed={typed}
              lastLine={dialogue.index === dialogue.lines.length - 1}
              routeLabel={dialogueRoute ? dialogue.routeLabel : undefined}
              onRoute={dialogueBuilding ? () => navigateTo(dialogueBuilding) : undefined}
              onAdvance={advanceDialogue}
            />
          )}

          {menuOpen && (
            <TownMenu
              visited={visited}
              currentId={targetBuilding?.id ?? null}
              night={night}
              onToggleNight={() => setNight((v) => !v)}
              onNavigate={navigateTo}
              onClose={() => setMenuOpen(false)}
            />
          )}
        </>
      )}

      <div className="sr-only" aria-live="polite">
        {liveMessage}
      </div>
      <nav className="sr-only" aria-label="Portfolio sections">
        <ul>
          {BUILDINGS.map((b) => (
            <li key={b.id}>
              <Link href={b.route}>
                {b.name}: {b.tagline}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
