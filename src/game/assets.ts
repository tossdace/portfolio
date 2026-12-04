import { NPCS, WATER_ZONES, WORLD, BUILDINGS } from './config';

export interface Assets {
  town: HTMLImageElement;
  player: HTMLImageElement;
  npcs: Record<string, HTMLImageElement>;
  animals: Record<string, HTMLImageElement>;
  /** 1 where the player may stand, indexed y * WORLD.width + x. */
  walk: Uint8Array;
  water: { x: number; y: number }[];
}

const ANIMAL_KINDS = ['dog', 'cat', 'chicken'] as const;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

function readPixels(img: HTMLImageElement): ImageData {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD.width;
  canvas.height = WORLD.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('2D canvas is not available');
  ctx.drawImage(img, 0, 0, WORLD.width, WORLD.height);
  return ctx.getImageData(0, 0, WORLD.width, WORLD.height);
}

/** Small deterministic generator so sparkle placement is stable between loads. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function findWaterPoints(pixels: ImageData): { x: number; y: number }[] {
  const { data, width } = pixels;
  const rand = mulberry32(7);
  const candidates: { x: number; y: number }[] = [];
  for (let y = 0; y < WORLD.height; y += 3) {
    for (let x = 0; x < WORLD.width; x += 3) {
      const inZone = WATER_ZONES.some((z) => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h);
      if (!inZone) continue;
      const inBuilding = BUILDINGS.some((b) => x >= b.hit.x && x < b.hit.x + b.hit.w && y >= b.hit.y && y < b.hit.y + b.hit.h);
      if (inBuilding) continue;
      const i = (y * width + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (b > 120 && b > r + 60 && b >= g) candidates.push({ x, y });
    }
  }
  const picked: { x: number; y: number }[] = [];
  const target = Math.min(260, candidates.length);
  for (let n = 0; n < target; n++) {
    picked.push(candidates[Math.floor(rand() * candidates.length)]);
  }
  return picked;
}

export async function loadAssets(onProgress?: (ratio: number) => void): Promise<Assets> {
  let done = 0;
  const track = <T,>(p: Promise<T>): Promise<T> =>
    p.then((value) => {
      done += 1;
      onProgress?.(done / total);
      return value;
    });
  const total = 3 + NPCS.length + ANIMAL_KINDS.length;

  const townP = track(loadImage('/game/town.webp'));
  const playerP = track(loadImage('/game/dhyan.png'));
  const walkP = track(loadImage('/game/town-walk.png'));
  const npcP = NPCS.map((n) => track(loadImage(`/game/npcs/${n.id}.png`)));
  const animalP = ANIMAL_KINDS.map((k) => track(loadImage(`/game/npcs/${k}.png`)));

  const [town, player, walkImg, npcImgs, animalImgs] = await Promise.all([
    townP,
    playerP,
    walkP,
    Promise.all(npcP),
    Promise.all(animalP),
  ]);

  const walkPixels = readPixels(walkImg);
  const walk = new Uint8Array(WORLD.width * WORLD.height);
  for (let i = 0; i < walk.length; i++) walk[i] = walkPixels.data[i * 4] > 127 ? 1 : 0;

  const water = findWaterPoints(readPixels(town));

  const npcs: Record<string, HTMLImageElement> = {};
  NPCS.forEach((n, i) => {
    npcs[n.id] = npcImgs[i];
  });
  const animals: Record<string, HTMLImageElement> = {};
  ANIMAL_KINDS.forEach((k, i) => {
    animals[k] = animalImgs[i];
  });

  return { town, player, npcs, animals, walk, water };
}
