import type { Assets } from './assets';
import {
  ANIMALS,
  BUILDINGS,
  BUTTERFLY_ZONES,
  CANOPIES,
  LAMPS,
  NPCS,
  PETAL_ZONES,
  SMOKE_EMITTERS,
  SPAWN,
  WORLD,
  type BuildingDef,
  type Direction,
  type NpcDef,
  type Rect,
} from './config';

export type Target = { kind: 'building'; id: string } | { kind: 'npc'; id: string } | null;
export type GameAction = 'interact' | 'talk' | 'escape';

export interface EngineOptions {
  reducedMotion: boolean;
  night: boolean;
  touch: boolean;
}

export interface EngineCallbacks {
  onTarget: (target: Target) => void;
  onAction: (action: GameAction) => void;
  onBuildingClick: (id: string) => void;
}

// Player sprite sheet layout (public/game/dhyan.png): 4 frames per row, rows are
// idle down/left/right/up followed by walk down/left/right/up. Cells are drawn at
// half size so the artwork stays crisp on high density screens.
const CELL_W = 128;
const CELL_H = 148;
const CELL_FEET = 134;
const SPRITE_SCALE = 0.5;
const DIRECTION_ROW: Record<Direction, number> = { down: 0, left: 1, right: 2, up: 3 };

const WALK_SPEED = 135;
const RUN_MULTIPLIER = 1.6;
const FRAME_RATE = 9;
// Keep the collision footprint under the character's boots, not the full
// sprite width. This lets the player squeeze around narrow scenery (such as
// the banner lamp-posts and the Chess Pavilion's rear path) without walking
// through solid pixels: the centre sample remains blocked by the prop itself.
const FOOT_POINTS: ReadonlyArray<readonly [number, number]> = [
  [-2, -1],
  [2, -1],
  [-2, 1],
  [2, 1],
  [0, 0],
];
const NPC_RADIUS = 17;
const NPC_TALK_RANGE = 58;

const FONT = '"PixelUI", "Trebuchet MS", system-ui, sans-serif';

interface NpcEntity {
  def: NpcDef;
  x: number;
  y: number;
  phase: number;
}

interface AnimalEntity {
  kind: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  radius: number;
  speed: number;
  targetX: number;
  targetY: number;
  wait: number;
  facing: 1 | -1;
}

interface Puff {
  x: number;
  y: number;
  age: number;
}

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  zone: number;
}

interface Butterfly {
  x: number;
  y: number;
  tx: number;
  ty: number;
  phase: number;
  color: string;
  zone: number;
}

interface Drawable {
  y: number;
  draw: () => void;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const inRect = (x: number, y: number, r: Rect) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

export class TownEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly assets: Assets;
  private readonly cb: EngineCallbacks;
  private readonly opts: EngineOptions;

  private raf = 0;
  private running = false;
  private lastTime = 0;
  private time = 0;

  private viewW = 0;
  private viewH = 0;
  private dpr = 1;
  private scale = 1;
  private camX = 0;
  private camY = 0;
  private cameraReady = false;

  private px: number = SPAWN.x;
  private py: number = SPAWN.y;
  private facing: Direction = 'down';
  private moving = false;
  private walkClock = 0;

  private readonly keys = new Set<string>();
  private axisX = 0;
  private axisY = 0;
  private frozen = false;
  private night: boolean;
  private target: Target = null;
  private hoverBuilding: BuildingDef | null = null;

  private readonly npcs: NpcEntity[];
  private readonly animals: AnimalEntity[];
  private readonly puffs: Puff[] = [];
  private puffTimer = 0;
  private readonly petals: Petal[] = [];
  private readonly butterflies: Butterfly[] = [];
  private readonly fireflies: { x: number; y: number; phase: number; r: number; speed: number }[] = [];

  constructor(canvas: HTMLCanvasElement, assets: Assets, cb: EngineCallbacks, opts: EngineOptions) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('2D canvas is not available');
    this.canvas = canvas;
    this.ctx = ctx;
    this.assets = assets;
    this.cb = cb;
    this.opts = opts;
    this.night = opts.night;

    this.npcs = NPCS.map((def, i) => ({ def, x: def.x, y: def.y, phase: i * 1.7 }));
    this.animals = ANIMALS.map((a) => ({
      kind: a.kind,
      x: a.home.x,
      y: a.home.y,
      homeX: a.home.x,
      homeY: a.home.y,
      radius: a.radius,
      speed: a.speed,
      targetX: a.home.x,
      targetY: a.home.y,
      wait: Math.random() * 2,
      facing: 1,
    }));

    if (!opts.reducedMotion) this.seedAmbient();
  }

  // ---------------------------------------------------------------- lifecycle

  start(): void {
    if (this.running) return;
    this.running = true;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.resize();
    this.lastTime = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
  }

  setFrozen(frozen: boolean): void {
    this.frozen = frozen;
    if (frozen) {
      this.keys.clear();
      this.axisX = 0;
      this.axisY = 0;
    }
  }

  /** Places the player at a walkable spot, e.g. in front of the building they just left. */
  teleport(x: number, y: number): void {
    if (this.canStand(x, y, x, y)) {
      this.px = x;
      this.py = y;
      this.facing = 'down';
      this.updateCamera(0, true);
    }
  }

  setNight(night: boolean): void {
    if (this.night === night) return;
    this.night = night;
    this.fireflies.length = 0;
    if (night && !this.opts.reducedMotion) this.seedFireflies();
  }

  setAxis(x: number, y: number): void {
    this.axisX = clamp(x, -1, 1);
    this.axisY = clamp(y, -1, 1);
  }

  getTarget(): Target {
    return this.target;
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = Math.max(1, Math.round(rect.width));
    this.viewH = Math.max(1, Math.round(rect.height));
    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
    // "Cover" scale: the whole town fills a wide screen like the reference
    // artwork, while tall phone screens follow the player along the map.
    this.scale = Math.max(this.viewW / WORLD.width, this.viewH / WORLD.height);
    this.updateCamera(0, true);
  }

  // -------------------------------------------------------------------- input

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const code = e.code;
    const movement = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    if (movement.includes(code)) {
      if (!this.frozen) {
        e.preventDefault();
        this.keys.add(code);
      }
      return;
    }
    if (e.repeat) return;
    if (code === 'ShiftLeft' || code === 'ShiftRight') {
      this.keys.add('Shift');
      return;
    }
    if (code === 'KeyE' || code === 'Enter' || code === 'Space') {
      const el = document.activeElement;
      // Let focused buttons and links handle Enter/Space themselves.
      if ((code === 'Enter' || code === 'Space') && el && el !== document.body && el !== this.canvas) return;
      e.preventDefault();
      this.cb.onAction('interact');
    } else if (code === 'KeyF') {
      this.cb.onAction('talk');
    } else if (code === 'Escape') {
      this.cb.onAction('escape');
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.keys.delete('Shift');
  };

  private readonly onBlur = (): void => {
    this.keys.clear();
  };

  private toWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: this.camX + (clientX - rect.left) / this.scale,
      y: this.camY + (clientY - rect.top) / this.scale,
    };
  }

  private buildingAt(x: number, y: number): BuildingDef | null {
    return BUILDINGS.find((b) => inRect(x, y, b.hit)) ?? null;
  }

  private readonly onPointerDown = (e: PointerEvent): void => {
    if (this.frozen || e.button > 0) return;
    const p = this.toWorld(e.clientX, e.clientY);
    const building = this.buildingAt(p.x, p.y);
    if (building) this.cb.onBuildingClick(building.id);
  };

  private readonly onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    const p = this.toWorld(e.clientX, e.clientY);
    const building = this.buildingAt(p.x, p.y);
    if (building !== this.hoverBuilding) {
      this.hoverBuilding = building;
      this.canvas.style.cursor = building ? 'pointer' : 'default';
    }
  };

  // ------------------------------------------------------------------ physics

  private walkAt(x: number, y: number): boolean {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= WORLD.width || iy >= WORLD.height) return false;

    // The two red-banner posts are lower on the artwork than the nearby
    // plaza lamp anchors in LAMPS. Use their actual map positions and move
    // the collision footprint slightly down so the player can pass around
    // the crossbar/banners without being stopped by their oversized mask.
    const authoringScale = WORLD.width / 1456;
    const bannerPosts = [
      { x: 645 * authoringScale, y: 500 * authoringScale },
      { x: 880 * authoringScale, y: 500 * authoringScale },
    ];
    for (const post of bannerPosts) {
      const dx = Math.abs(x - post.x);
      const dy = Math.abs(y - post.y);
      const distance = Math.hypot(dx, dy);
      // Preserve a narrow solid core for the pole; clear a broad ring around
      // the prop so movement can pass beside its banners and base.
      if (distance < 9) return false;
      if (distance <= 62) return true;
    }

    // Narrow rear lane along the north edge of the Chess Pavilion. This
    // stays above the building footprint (whose authored top edge is y=470)
    // and connects the path behind the pavilion without opening its walls.
    const behindChessPavilion =
      x >= 322 * authoringScale &&
      x <= 520 * authoringScale &&
      y >= 448 * authoringScale &&
      y < 470 * authoringScale;
    if (behindChessPavilion) return true;

    return this.assets.walk[iy * WORLD.width + ix] === 1;
  }

  private canStand(x: number, y: number, fromX: number, fromY: number): boolean {
    for (const [dx, dy] of FOOT_POINTS) {
      if (!this.walkAt(x + dx, y + dy)) return false;
    }
    for (const n of this.npcs) {
      const next = Math.hypot(x - n.x, y - n.y);
      if (next < NPC_RADIUS && next < Math.hypot(fromX - n.x, fromY - n.y)) return false;
    }
    return true;
  }

  private update(dt: number): void {
    this.time += dt;

    let ix = 0;
    let iy = 0;
    if (!this.frozen) {
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
      if (ix === 0 && iy === 0) {
        ix = this.axisX;
        iy = this.axisY;
      }
    }
    const len = Math.hypot(ix, iy);
    this.moving = len > 0.12;
    if (this.moving) {
      const nx = ix / Math.max(len, 1);
      const ny = iy / Math.max(len, 1);
      const speed = WALK_SPEED * (this.keys.has('Shift') ? RUN_MULTIPLIER : 1) * Math.min(len, 1);
      const stepX = nx * speed * dt;
      const stepY = ny * speed * dt;
      if (this.canStand(this.px + stepX, this.py, this.px, this.py)) this.px += stepX;
      if (this.canStand(this.px, this.py + stepY, this.px, this.py)) this.py += stepY;
      if (Math.abs(nx) > Math.abs(ny)) this.facing = nx < 0 ? 'left' : 'right';
      else this.facing = ny < 0 ? 'up' : 'down';
      this.walkClock += dt * FRAME_RATE * (this.keys.has('Shift') ? RUN_MULTIPLIER : 1);
    } else {
      this.walkClock = 0;
    }

    this.updateAnimals(dt);
    this.updateTarget();
    if (!this.opts.reducedMotion) this.updateAmbient(dt);
    this.updateCamera(dt, false);
  }

  private updateAnimals(dt: number): void {
    if (this.opts.reducedMotion) return;
    for (const a of this.animals) {
      if (a.wait > 0) {
        a.wait -= dt;
        continue;
      }
      const dx = a.targetX - a.x;
      const dy = a.targetY - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 3) {
        a.wait = 1.5 + Math.random() * 4;
        const angle = Math.random() * Math.PI * 2;
        const r = Math.random() * a.radius;
        const tx = a.homeX + Math.cos(angle) * r;
        const ty = a.homeY + Math.sin(angle) * r * 0.6;
        if (this.walkAt(tx, ty) && this.walkAt(tx - 8, ty) && this.walkAt(tx + 8, ty)) {
          a.targetX = tx;
          a.targetY = ty;
        } else {
          a.targetX = a.x;
          a.targetY = a.y;
        }
        continue;
      }
      const sx = (dx / dist) * a.speed * dt;
      const sy = (dy / dist) * a.speed * dt;
      if (this.walkAt(a.x + sx, a.y + sy) && Math.hypot(a.x + sx - this.px, a.y + sy - this.py) > 16) {
        a.x += sx;
        a.y += sy;
        if (Math.abs(sx) > 0.01) a.facing = sx < 0 ? -1 : 1;
      } else {
        a.targetX = a.x;
        a.targetY = a.y;
        a.wait = 0.8;
      }
    }
  }

  private updateTarget(): void {
    let next: Target = null;
    for (const b of BUILDINGS) {
      if (inRect(this.px, this.py, b.trigger)) {
        next = { kind: 'building', id: b.id };
        break;
      }
    }
    if (!next) {
      let best = NPC_TALK_RANGE;
      for (const n of this.npcs) {
        const d = Math.hypot(n.x - this.px, n.y - this.py);
        if (d < best) {
          best = d;
          next = { kind: 'npc', id: n.def.id };
        }
      }
    }
    const changed =
      (next?.kind ?? null) !== (this.target?.kind ?? null) || (next?.id ?? null) !== (this.target?.id ?? null);
    if (changed) {
      this.target = next;
      this.cb.onTarget(next);
    }
  }

  private updateCamera(dt: number, snap: boolean): void {
    const visW = this.viewW / this.scale;
    const visH = this.viewH / this.scale;
    const maxX = Math.max(0, WORLD.width - visW);
    const maxY = Math.max(0, WORLD.height - visH);
    const tx = clamp(this.px - visW / 2, 0, maxX);
    const ty = clamp(this.py - visH * 0.55, 0, maxY);
    if (snap || !this.cameraReady || this.opts.reducedMotion) {
      this.camX = tx;
      this.camY = ty;
      this.cameraReady = true;
      return;
    }
    const k = 1 - Math.exp(-7 * dt);
    this.camX += (tx - this.camX) * k;
    this.camY += (ty - this.camY) * k;
  }

  // ------------------------------------------------------------------ ambient

  private seedAmbient(): void {
    PETAL_ZONES.forEach((z, zone) => {
      for (let i = 0; i < 9; i++) {
        this.petals.push({
          x: z.x + Math.random() * z.w,
          y: z.y + Math.random() * (z.h + 160),
          vx: -6 - Math.random() * 6,
          vy: 9 + Math.random() * 9,
          phase: Math.random() * 6.28,
          zone,
        });
      }
    });
    const colors = ['#ffd24a', '#ff8ac0', '#8fd8ff'];
    BUTTERFLY_ZONES.forEach((z, zone) => {
      const x = z.x + Math.random() * z.w;
      const y = z.y + Math.random() * z.h;
      this.butterflies.push({ x, y, tx: x, ty: y, phase: Math.random() * 6.28, color: colors[zone % colors.length], zone });
    });
    if (this.night) this.seedFireflies();
  }

  private seedFireflies(): void {
    for (let i = 0; i < 34; i++) {
      this.fireflies.push({
        x: 80 + Math.random() * (WORLD.width - 160),
        y: 80 + Math.random() * (WORLD.height - 200),
        phase: Math.random() * 6.28,
        r: 10 + Math.random() * 26,
        speed: 0.3 + Math.random() * 0.6,
      });
    }
  }

  private updateAmbient(dt: number): void {
    this.puffTimer -= dt;
    if (this.puffTimer <= 0 && this.puffs.length < 30) {
      this.puffTimer = 0.9;
      for (const e of SMOKE_EMITTERS) this.puffs.push({ x: e.x, y: e.y, age: 0 });
    }
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.age += dt;
      p.y -= 12 * dt;
      p.x += 5 * dt;
      if (p.age > 3.2) this.puffs.splice(i, 1);
    }
    for (const p of this.petals) {
      p.x += (p.vx + Math.sin(this.time * 1.4 + p.phase) * 8) * dt;
      p.y += p.vy * dt;
      const z = PETAL_ZONES[p.zone];
      if (p.y > z.y + z.h + 140 || p.x < z.x - 140) {
        p.x = z.x + Math.random() * z.w;
        p.y = z.y - 10;
      }
    }
    for (const b of this.butterflies) {
      const z = BUTTERFLY_ZONES[b.zone];
      const dx = b.tx - b.x;
      const dy = b.ty - b.y;
      const d = Math.hypot(dx, dy);
      if (d < 4) {
        b.tx = z.x + Math.random() * z.w;
        b.ty = z.y + Math.random() * z.h;
      } else {
        b.x += (dx / d) * 28 * dt + Math.sin(this.time * 5 + b.phase) * 0.3;
        b.y += (dy / d) * 28 * dt + Math.cos(this.time * 4 + b.phase) * 0.3;
      }
    }
  }

  // ---------------------------------------------------------------- rendering

  private readonly frame = (now: number): void => {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.update(dt);
    this.render();
    this.raf = requestAnimationFrame(this.frame);
  };

  private render(): void {
    const { ctx, dpr, scale } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#10170d';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const s = dpr * scale;
    ctx.setTransform(s, 0, 0, s, -this.camX * s, -this.camY * s);
    ctx.drawImage(this.assets.town, 0, 0, WORLD.width, WORLD.height);

    this.drawWaterSparkles();
    if (!this.opts.reducedMotion) this.drawSmoke();

    const drawables: Drawable[] = [
      { y: this.py, draw: () => this.drawPlayer() },
      ...this.npcs.map((n) => ({ y: n.y, draw: () => this.drawNpc(n) })),
      ...this.animals.map((a) => ({ y: a.y, draw: () => this.drawAnimal(a) })),
    ];
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    this.drawCanopies();
    if (!this.opts.reducedMotion) {
      this.drawPetals();
      this.drawButterflies();
    }
    this.drawLighting();
    this.drawPrompt();
    this.drawVignette();
  }

  private shadow(x: number, y: number, rx: number, ry: number, alpha = 0.3): void {
    const { ctx } = this;
    ctx.fillStyle = `rgba(18, 8, 24, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawPlayer(): void {
    const { ctx } = this;
    const row = DIRECTION_ROW[this.facing] + (this.moving ? 4 : 0);
    const frame = this.moving ? Math.floor(this.walkClock) % 4 : 0;
    const bob = !this.moving && !this.opts.reducedMotion ? Math.sin(this.time * 2.4) * 0.7 : 0;
    const w = CELL_W * SPRITE_SCALE;
    const h = CELL_H * SPRITE_SCALE;
    this.shadow(this.px, this.py + 1, 13, 4.5, 0.32);
    ctx.drawImage(
      this.assets.player,
      frame * CELL_W,
      row * CELL_H,
      CELL_W,
      CELL_H,
      this.px - w / 2,
      this.py - CELL_FEET * SPRITE_SCALE + bob,
      w,
      h,
    );
  }

  private drawNpc(n: NpcEntity): void {
    const img = this.assets.npcs[n.def.id];
    if (!img) return;
    const w = img.width * 0.5;
    const h = img.height * 0.5;
    const bob = this.opts.reducedMotion ? 0 : Math.sin(this.time * 2 + n.phase) * 0.8;
    this.shadow(n.x, n.y, w * 0.38, 4, 0.28);
    this.ctx.drawImage(img, n.x - w / 2, n.y - h + bob, w, h);
  }

  private drawAnimal(a: AnimalEntity): void {
    const img = this.assets.animals[a.kind];
    if (!img) return;
    const w = img.width * 0.5;
    const h = img.height * 0.5;
    const hop = this.opts.reducedMotion || a.wait > 0 ? 0 : Math.abs(Math.sin(this.time * 9)) * 1.6;
    const { ctx } = this;
    this.shadow(a.x, a.y, w * 0.4, 3, 0.25);
    ctx.save();
    ctx.translate(a.x, a.y - hop);
    ctx.scale(a.facing, 1);
    ctx.drawImage(img, -w / 2, -h, w, h);
    ctx.restore();
  }

  private drawCanopies(): void {
    if (this.py >= Math.max(...CANOPIES.map((c) => c.base))) return;
    const { ctx } = this;
    for (const c of CANOPIES) {
      if (this.py >= c.base) continue;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(c.cx, c.cy, c.rx, c.ry, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(
        this.assets.town,
        c.cx - c.rx,
        c.cy - c.ry,
        c.rx * 2,
        c.ry * 2,
        c.cx - c.rx,
        c.cy - c.ry,
        c.rx * 2,
        c.ry * 2,
      );
      ctx.restore();
    }
  }

  private drawWaterSparkles(): void {
    if (this.opts.reducedMotion) return;
    const { ctx } = this;
    const t = this.time;
    this.assets.water.forEach((p, i) => {
      const phase = (i * 0.6180339) % 1;
      const v = Math.sin(t * 1.5 + phase * 6.2832);
      if (v < 0.78) return;
      const a = (v - 0.78) / 0.22;
      ctx.fillStyle = `rgba(215, 248, 255, ${0.25 + a * 0.6})`;
      ctx.fillRect(p.x, p.y, 2, 2);
      if (a > 0.7) {
        ctx.fillRect(p.x - 2, p.y, 6, 2);
        ctx.fillRect(p.x, p.y - 2, 2, 6);
      }
    });
  }

  private drawSmoke(): void {
    const { ctx } = this;
    for (const p of this.puffs) {
      const k = p.age / 3.2;
      ctx.fillStyle = `rgba(236, 228, 238, ${0.42 * (1 - k)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3 + k * 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawPetals(): void {
    const { ctx } = this;
    for (const p of this.petals) {
      const tilt = Math.sin(this.time * 3 + p.phase);
      ctx.fillStyle = tilt > 0 ? '#ffb6d6' : '#f58cbc';
      ctx.fillRect(p.x, p.y, 3, 2 + tilt);
    }
  }

  private drawButterflies(): void {
    const { ctx } = this;
    for (const b of this.butterflies) {
      const flap = Math.abs(Math.sin(this.time * 16 + b.phase));
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x - 3 * flap - 1, b.y - 2, 3 * flap + 1, 4);
      ctx.fillRect(b.x + 1, b.y - 2, 3 * flap + 1, 4);
      ctx.fillStyle = '#2a1a22';
      ctx.fillRect(b.x - 0.5, b.y - 2, 1.5, 5);
    }
  }

  private drawLighting(): void {
    const { ctx } = this;
    const night = this.night;
    if (night) {
      ctx.fillStyle = 'rgba(14, 18, 62, 0.46)';
      ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    LAMPS.forEach((l, i) => {
      const flicker = this.opts.reducedMotion
        ? 1
        : 1 + 0.1 * Math.sin(this.time * 7 + i * 1.7) + 0.05 * Math.sin(this.time * 13.3 + i);
      const radius = (night ? 64 : 36) * flicker;
      const alpha = night ? 0.5 : 0.16;
      const g = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, radius);
      g.addColorStop(0, `rgba(255, 196, 96, ${alpha})`);
      g.addColorStop(1, 'rgba(255, 150, 40, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(l.x - radius, l.y - radius, radius * 2, radius * 2);
    });
    if (night && !this.opts.reducedMotion) {
      for (const f of this.fireflies) {
        const ang = this.time * f.speed + f.phase;
        const x = f.x + Math.cos(ang) * f.r;
        const y = f.y + Math.sin(ang * 1.3) * f.r * 0.6;
        const a = Math.max(0, Math.sin(this.time * 2 + f.phase * 3));
        const g = ctx.createRadialGradient(x, y, 0, x, y, 7);
        g.addColorStop(0, `rgba(255, 248, 150, ${0.9 * a})`);
        g.addColorStop(1, 'rgba(255, 240, 120, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - 7, y - 7, 14, 14);
      }
    }
    ctx.restore();
  }

  private findLabel(): { label: string; key: string; x: number; y: number } | null {
    const t = this.target;
    if (!t) return null;
    if (t.kind === 'building') {
      const b = BUILDINGS.find((x) => x.id === t.id);
      return b ? { label: `Enter ${b.name}`, key: 'E', x: this.px, y: this.py - 82 } : null;
    }
    const n = this.npcs.find((x) => x.def.id === t.id);
    return n
      ? { label: `Talk to ${n.def.name}`, key: this.opts.touch ? 'E' : 'F', x: n.x, y: n.y - 78 }
      : null;
  }

  private drawPrompt(): void {
    if (this.frozen) return;
    const info = this.findLabel();
    if (!info) return;
    const { ctx, dpr, scale } = this;
    const s = dpr * scale;
    const sx = (info.x - this.camX) * s;
    const bob = this.opts.reducedMotion ? 0 : Math.sin(this.time * 4) * 2 * dpr;
    const sy = (info.y - this.camY) * s + bob;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const fontPx = Math.round(15 * dpr);
    ctx.font = `600 ${fontPx}px ${FONT}`;
    ctx.textBaseline = 'middle';
    const textW = ctx.measureText(info.label).width;
    const pad = 9 * dpr;
    const key = 24 * dpr;
    const w = pad + key + 8 * dpr + textW + pad;
    const h = 34 * dpr;
    const x = clamp(sx - w / 2, 6 * dpr, this.canvas.width - w - 6 * dpr);
    const y = clamp(sy - h / 2, 6 * dpr, this.canvas.height - h - 6 * dpr);

    ctx.fillStyle = 'rgba(26, 14, 36, 0.94)';
    ctx.strokeStyle = '#f2b94a';
    ctx.lineWidth = 2 * dpr;
    this.roundRect(x, y, w, h, 6 * dpr);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f7ead0';
    this.roundRect(x + pad - 2 * dpr, y + (h - key) / 2, key, key, 4 * dpr);
    ctx.fill();
    ctx.fillStyle = '#4a2a1a';
    ctx.textAlign = 'center';
    ctx.fillText(info.key, x + pad - 2 * dpr + key / 2, y + h / 2 + dpr);
    ctx.fillStyle = '#fbefd5';
    ctx.textAlign = 'left';
    ctx.fillText(info.label, x + pad + key + 6 * dpr, y + h / 2 + dpr);

    // pointer notch
    ctx.fillStyle = '#f2b94a';
    ctx.beginPath();
    const nx = clamp(sx, x + 14 * dpr, x + w - 14 * dpr);
    ctx.moveTo(nx - 6 * dpr, y + h);
    ctx.lineTo(nx + 6 * dpr, y + h);
    ctx.lineTo(nx, y + h + 7 * dpr);
    ctx.closePath();
    ctx.fill();
  }

  private roundRect(x: number, y: number, w: number, h: number, r: number): void {
    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  private drawVignette(): void {
    const { ctx, canvas } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const w = canvas.width;
    const h = canvas.height;
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.5, w / 2, h / 2, Math.max(w, h) * 0.78);
    g.addColorStop(0, 'rgba(10, 4, 18, 0)');
    g.addColorStop(1, `rgba(10, 4, 18, ${this.night ? 0.5 : 0.32})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
}
