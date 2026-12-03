import { GAME_CONFIG, TILE_PALETTE, type Tile, type TileType } from '@/game/types';

function createEmptyMap(): Tile[][] {
  const map: Tile[][] = [];
  for (let y = 0; y < GAME_CONFIG.mapHeight; y++) {
    map[y] = [];
    for (let x = 0; x < GAME_CONFIG.mapWidth; x++) {
      map[y][x] = {
        type: 'grass',
        walkable: true,
        layer: 'ground',
      };
    }
  }
  return map;
}

function setTile(map: Tile[][], x: number, y: number, type: TileType, walkable: boolean, layer: Tile['layer'] = 'ground') {
  if (x >= 0 && x < GAME_CONFIG.mapWidth && y >= 0 && y < GAME_CONFIG.mapHeight) {
    map[y][x] = { type, walkable, layer };
  }
}

function drawRect(map: Tile[][], x: number, y: number, w: number, h: number, type: TileType, walkable: boolean, layer: Tile['layer'] = 'ground') {
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      setTile(map, x + dx, y + dy, type, walkable, layer);
    }
  }
}

function drawLine(map: Tile[][], x1: number, y1: number, x2: number, y2: number, type: TileType, walkable: boolean, layer: Tile['layer'] = 'ground') {
  const dx = Math.abs(x2 - x1);
  const dy = Math.abs(y2 - y1);
  const sx = x1 < x2 ? 1 : -1;
  const sy = y1 < y2 ? 1 : -1;
  let err = dx - dy;
  let x = x1;
  let y = y1;

  while (true) {
    setTile(map, x, y, type, walkable, layer);
    if (x === x2 && y === y2) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
}

export function generateTownMap(): Tile[][] {
  const map = createEmptyMap();

  // Main cobblestone paths
  // Vertical main path
  drawRect(map, 31, 0, 2, 48, 'cobblestone', true);
  // Horizontal main path
  drawRect(map, 0, 23, 64, 2, 'cobblestone', true);

  // Paths to buildings
  // Museum path (north)
  drawRect(map, 31, 0, 2, 14, 'cobblestone', true);
  // Laboratory path (north-east)
  drawRect(map, 31, 3, 18, 2, 'cobblestone', true);
  drawRect(map, 52, 3, 2, 10, 'cobblestone', true);
  // Library path (west-central)
  drawRect(map, 11, 23, 2, 7, 'cobblestone', true);
  drawRect(map, 0, 29, 12, 2, 'cobblestone', true);
  // Town Hall path (east-central)
  drawRect(map, 33, 23, 19, 2, 'cobblestone', true);
  drawRect(map, 52, 25, 2, 6, 'cobblestone', true);
  // Chess Pavilion path (south-west)
  drawRect(map, 11, 25, 2, 11, 'cobblestone', true);
  drawRect(map, 0, 35, 12, 2, 'cobblestone', true);
  drawRect(map, 11, 35, 2, 10, 'cobblestone', true);
  // Post Office path (south-east)
  drawRect(map, 33, 25, 19, 2, 'cobblestone', true);
  drawRect(map, 52, 27, 2, 9, 'cobblestone', true);
  drawRect(map, 52, 35, 2, 10, 'cobblestone', true);

  // Central plaza
  drawRect(map, 29, 21, 6, 6, 'plaza', true);

  // River - flowing from northwest to southeast
  // Upper section
  drawRect(map, 0, 5, 8, 3, 'water', false);
  drawRect(map, 8, 6, 6, 2, 'water', false);
  drawRect(map, 14, 7, 8, 2, 'water', false);
  drawRect(map, 22, 8, 6, 2, 'water', false);
  // Bridge at x=28, y=8
  drawRect(map, 28, 8, 4, 2, 'bridge', true);
  // Lower section
  drawRect(map, 32, 9, 8, 2, 'water', false);
  drawRect(map, 40, 10, 6, 2, 'water', false);
  drawRect(map, 46, 11, 8, 2, 'water', false);
  drawRect(map, 54, 12, 10, 3, 'water', false);

  // River second branch - south side
  drawRect(map, 0, 30, 10, 2, 'water', false);
  drawRect(map, 10, 31, 8, 2, 'water', false);
  drawRect(map, 18, 32, 6, 2, 'water', false);
  // Bridge at x=24, y=32
  drawRect(map, 24, 32, 4, 2, 'bridge', true);
  drawRect(map, 28, 33, 8, 2, 'water', false);
  drawRect(map, 36, 34, 10, 2, 'water', false);
  drawRect(map, 46, 35, 8, 2, 'water', false);
  drawRect(map, 54, 36, 10, 3, 'water', false);

  // Trees and vegetation
  // Oak trees around the map
  const oakTrees = [
    [2, 2], [5, 1], [10, 3], [15, 2], [20, 1], [25, 3],
    [2, 10], [5, 12], [10, 11], [15, 13], [20, 10], [25, 12],
    [2, 20], [5, 22], [10, 21], [15, 23], [20, 20], [25, 22],
    [2, 35], [5, 37], [10, 36], [15, 38], [20, 35], [25, 37],
    [2, 44], [5, 46], [10, 45], [15, 44], [20, 46], [25, 45],
    [58, 2], [61, 1], [58, 10], [61, 12], [58, 20], [61, 21],
    [58, 35], [61, 37], [58, 44], [61, 46],
  ];
  oakTrees.forEach(([x, y]) => setTile(map, x, y, 'tree_oak', false, 'collision'));

  // Palm trees near water and in south
  const palmTrees = [
    [8, 7], [16, 8], [42, 11], [52, 13],
    [8, 36], [18, 37], [37, 40], [42, 43], [55, 42],
  ];
  palmTrees.forEach(([x, y]) => setTile(map, x, y, 'tree_palm', false, 'collision'));

  // Bushes
  const bushes = [
    [3, 5], [4, 5], [6, 5], [7, 5],
    [3, 6], [4, 6], [6, 6], [7, 6],
    [3, 7], [4, 7], [6, 7], [7, 7],
    [9, 9], [10, 9], [11, 9],
    [17, 10], [18, 10], [19, 10],
    [23, 11], [24, 11],
    [30, 12], [31, 12],
    [3, 32], [4, 32], [5, 32],
    [13, 34], [14, 34], [15, 34],
    [19, 35], [20, 35],
    [25, 36], [26, 36],
    [32, 36], [33, 36],
    [38, 37], [39, 37],
    [44, 36], [45, 36],
    [50, 38], [51, 38],
    [56, 39], [57, 39],
  ];
  bushes.forEach(([x, y]) => setTile(map, x, y, 'bush', false, 'collision'));

  // Flowers
  const flowerRed = [
    [29, 20], [30, 20], [31, 20], [32, 20], [33, 20], [34, 20],
    [29, 27], [30, 27], [31, 27], [32, 27], [33, 27], [34, 27],
    [27, 23], [27, 24], [27, 25], [27, 26],
    [36, 23], [36, 24], [36, 25], [36, 26],
  ];
  flowerRed.forEach(([x, y]) => setTile(map, x, y, 'flower_red', true, 'ground_decoration'));

  const flowerYellow = [
    [28, 19], [28, 28], [37, 19], [37, 28],
    [26, 22], [38, 22], [26, 27], [38, 27],
  ];
  flowerYellow.forEach(([x, y]) => setTile(map, x, y, 'flower_yellow', true, 'ground_decoration'));

  const flowerBlue = [
    [28, 20], [28, 27], [37, 20], [37, 27],
    [27, 22], [37, 22], [27, 28], [37, 28],
  ];
  flowerBlue.forEach(([x, y]) => setTile(map, x, y, 'flower_blue', true, 'ground_decoration'));

  // Fences around buildings
  // Museum fence
  for (let x = 23; x <= 39; x++) {
    setTile(map, x, 2, 'fence_h', false, 'collision');
    setTile(map, x, 15, 'fence_h', false, 'collision');
  }
  for (let y = 2; y <= 15; y++) {
    setTile(map, 23, y, 'fence_v', false, 'collision');
    setTile(map, 39, y, 'fence_v', false, 'collision');
  }
  // Gate at entrance
  setTile(map, 30, 2, 'cobblestone', true, 'ground');
  setTile(map, 31, 2, 'cobblestone', true, 'ground');
  setTile(map, 32, 2, 'cobblestone', true, 'ground');

  // Laboratory fence
  for (let x = 45; x <= 59; x++) {
    setTile(map, x, 2, 'fence_h', false, 'collision');
    setTile(map, x, 13, 'fence_h', false, 'collision');
  }
  for (let y = 2; y <= 13; y++) {
    setTile(map, 45, y, 'fence_v', false, 'collision');
    setTile(map, 59, y, 'fence_v', false, 'collision');
  }
  setTile(map, 51, 2, 'cobblestone', true, 'ground');
  setTile(map, 52, 2, 'cobblestone', true, 'ground');
  setTile(map, 53, 2, 'cobblestone', true, 'ground');

  // Library fence
  for (let x = 3; x <= 18; x++) {
    setTile(map, x, 17, 'fence_h', false, 'collision');
    setTile(map, x, 30, 'fence_h', false, 'collision');
  }
  for (let y = 17; y <= 30; y++) {
    setTile(map, 3, y, 'fence_v', false, 'collision');
    setTile(map, 18, y, 'fence_v', false, 'collision');
  }
  setTile(map, 10, 17, 'cobblestone', true, 'ground');
  setTile(map, 11, 17, 'cobblestone', true, 'ground');
  setTile(map, 12, 17, 'cobblestone', true, 'ground');

  // Town Hall fence
  for (let x = 44; x <= 60; x++) {
    setTile(map, x, 17, 'fence_h', false, 'collision');
    setTile(map, x, 31, 'fence_h', false, 'collision');
  }
  for (let y = 17; y <= 31; y++) {
    setTile(map, 44, y, 'fence_v', false, 'collision');
    setTile(map, 60, y, 'fence_v', false, 'collision');
  }
  setTile(map, 51, 17, 'cobblestone', true, 'ground');
  setTile(map, 52, 17, 'cobblestone', true, 'ground');
  setTile(map, 53, 17, 'cobblestone', true, 'ground');

  // Chess Pavilion fence
  for (let x = 5; x <= 17; x++) {
    setTile(map, x, 35, 'fence_h', false, 'collision');
    setTile(map, x, 45, 'fence_h', false, 'collision');
  }
  for (let y = 35; y <= 45; y++) {
    setTile(map, 5, y, 'fence_v', false, 'collision');
    setTile(map, 17, y, 'fence_v', false, 'collision');
  }
  setTile(map, 10, 35, 'cobblestone', true, 'ground');
  setTile(map, 11, 35, 'cobblestone', true, 'ground');
  setTile(map, 12, 35, 'cobblestone', true, 'ground');

  // Post Office fence
  for (let x = 45; x <= 59; x++) {
    setTile(map, x, 35, 'fence_h', false, 'collision');
    setTile(map, x, 45, 'fence_h', false, 'collision');
  }
  for (let y = 35; y <= 45; y++) {
    setTile(map, 45, y, 'fence_v', false, 'collision');
    setTile(map, 59, y, 'fence_v', false, 'collision');
  }
  setTile(map, 51, 35, 'cobblestone', true, 'ground');
  setTile(map, 52, 35, 'cobblestone', true, 'ground');
  setTile(map, 53, 35, 'cobblestone', true, 'ground');

  // Benches
  const benches = [
    [29, 20], [34, 20], [29, 27], [34, 27],
    [27, 23], [36, 23], [27, 26], [36, 26],
    [10, 16], [11, 16], [52, 16], [53, 16],
    [10, 32], [11, 32], [52, 32], [53, 32],
  ];
  benches.forEach(([x, y]) => setTile(map, x, y, 'bench', false, 'collision'));

  // Lamps
  const lamps = [
    [28, 20], [35, 20], [28, 27], [35, 27],
    [28, 23], [35, 23], [28, 26], [35, 26],
    [9, 16], [13, 16], [51, 16], [55, 16],
    [9, 32], [13, 32], [51, 32], [55, 32],
  ];
  lamps.forEach(([x, y]) => setTile(map, x, y, 'lamp', false, 'collision'));

  // Signs near building entrances
  const signs = [
    [30, 14], [52, 13], [11, 30], [52, 31], [11, 45], [52, 45],
  ];
  signs.forEach(([x, y]) => setTile(map, x, y, 'sign', false, 'collision'));

  // Rocks
  const rocks = [
    [1, 1], [62, 1], [1, 46], [62, 46],
    [3, 3], [60, 3], [3, 44], [60, 44],
    [8, 4], [54, 4], [8, 42], [54, 42],
    [18, 5], [44, 5], [18, 43], [44, 43],
  ];
  rocks.forEach(([x, y]) => setTile(map, x, y, 'rock', false, 'collision'));

  // Dirt paths (worn paths)
  const dirtPaths = [
    [29, 15], [30, 15], [31, 15], [32, 15], [33, 15],
    [51, 13], [52, 13], [53, 13],
    [10, 30], [11, 30], [12, 30],
    [51, 31], [52, 31], [53, 31],
    [10, 45], [11, 45], [12, 45],
    [51, 45], [52, 45], [53, 45],
  ];
  dirtPaths.forEach(([x, y]) => setTile(map, x, y, 'dirt', true, 'ground'));

  // Walkable crossings connect the lower riverbank to the town center.
  drawRect(map, 10, 31, 26, 4, 'bridge', true);
  drawRect(map, 36, 34, 10, 2, 'bridge', true);

  // Paths to the north-east buildings and the southern entrances.
  drawRect(map, 30, 15, 25, 1, 'cobblestone', true);
  drawRect(map, 40, 15, 1, 9, 'cobblestone', true);
  drawRect(map, 51, 14, 3, 2, 'cobblestone', true);
  drawRect(map, 33, 32, 21, 3, 'cobblestone', true);
  drawRect(map, 19, 34, 1, 13, 'cobblestone', true);
  drawRect(map, 11, 46, 9, 1, 'cobblestone', true);
  drawRect(map, 44, 35, 2, 12, 'cobblestone', true);
  drawRect(map, 44, 46, 9, 1, 'cobblestone', true);

  // Building footprints (collision layer)
  // Museum
  drawRect(map, 24, 3, 16, 12, 'building_wall', false, 'collision');
  // Laboratory
  drawRect(map, 46, 3, 14, 11, 'building_wall', false, 'collision');
  // Library
  drawRect(map, 4, 18, 15, 13, 'building_wall', false, 'collision');
  // Town Hall
  drawRect(map, 45, 18, 16, 14, 'building_wall', false, 'collision');
  // Chess Pavilion
  drawRect(map, 6, 36, 12, 10, 'building_wall', false, 'collision');
  // Post Office
  drawRect(map, 46, 36, 14, 10, 'building_wall', false, 'collision');

  // Building entrances (walkable)
  setTile(map, 31, 14, 'building_door', true, 'collision');
  setTile(map, 52, 13, 'building_door', true, 'collision');
  setTile(map, 11, 30, 'building_door', true, 'collision');
  setTile(map, 52, 31, 'building_door', true, 'collision');
  setTile(map, 11, 45, 'building_door', true, 'collision');
  setTile(map, 52, 45, 'building_door', true, 'collision');

  // Keep the approaches open after walls, fences and decorations are laid down.
  drawRect(map, 30, 15, 3, 1, 'cobblestone', true);
  drawRect(map, 51, 14, 3, 1, 'cobblestone', true);
  drawRect(map, 10, 31, 26, 4, 'bridge', true);
  drawRect(map, 36, 34, 10, 2, 'bridge', true);
  drawRect(map, 33, 32, 21, 3, 'cobblestone', true);
  drawRect(map, 19, 34, 1, 13, 'cobblestone', true);
  drawRect(map, 11, 46, 9, 1, 'cobblestone', true);
  drawRect(map, 44, 35, 2, 12, 'cobblestone', true);
  drawRect(map, 44, 46, 9, 1, 'cobblestone', true);

  // Restore the six door tiles after the surrounding path pass.
  setTile(map, 31, 14, 'building_door', true, 'collision');
  setTile(map, 52, 13, 'building_door', true, 'collision');
  setTile(map, 11, 30, 'building_door', true, 'collision');
  setTile(map, 52, 31, 'building_door', true, 'collision');
  setTile(map, 11, 45, 'building_door', true, 'collision');
  setTile(map, 52, 45, 'building_door', true, 'collision');

  return map;
}

export function getCollisionMap(map: Tile[][]): boolean[][] {
  const collision: boolean[][] = [];
  for (let y = 0; y < GAME_CONFIG.mapHeight; y++) {
    collision[y] = [];
    for (let x = 0; x < GAME_CONFIG.mapWidth; x++) {
      collision[y][x] = !map[y][x].walkable;
    }
  }
  return collision;
}

export function getWalkableMap(map: Tile[][]): boolean[][] {
  const walkable: boolean[][] = [];
  for (let y = 0; y < GAME_CONFIG.mapHeight; y++) {
    walkable[y] = [];
    for (let x = 0; x < GAME_CONFIG.mapWidth; x++) {
      walkable[y][x] = map[y][x].walkable;
    }
  }
  return walkable;
}

export const TOWN_MAP = generateTownMap();
export const COLLISION_MAP = getCollisionMap(TOWN_MAP);
export const WALKABLE_MAP = getWalkableMap(TOWN_MAP);