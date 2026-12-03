export type Direction = 'up' | 'down' | 'left' | 'right';

export type TileType =
  | 'grass'
  | 'dirt'
  | 'cobblestone'
  | 'water'
  | 'bridge'
  | 'flower_red'
  | 'flower_yellow'
  | 'flower_blue'
  | 'bush'
  | 'tree_oak'
  | 'tree_palm'
  | 'fence_h'
  | 'fence_v'
  | 'rock'
  | 'bench'
  | 'lamp'
  | 'sign'
  | 'building_wall'
  | 'building_roof'
  | 'building_door'
  | 'building_window'
  | 'plaza';

export interface Tile {
  type: TileType;
  walkable: boolean;
  layer: 'ground' | 'ground_decoration' | 'collision' | 'above';
}

export interface Building {
  id: string;
  name: string;
  route: string;
  x: number;
  y: number;
  width: number;
  height: number;
  entrance: { x: number; y: number; direction: Direction };
  collisionBounds: { x: number; y: number; width: number; height: number };
  roofColor: string;
  wallColor: string;
  accentColor: string;
}

export interface NPC {
  name: string;
  role: string;
  location: string;
  spriteKey: string;
  dialogue?: string[];
}

export interface PlayerState {
  x: number;
  y: number;
  direction: Direction;
  isMoving: boolean;
  animationFrame: number;
  animationTimer: number;
}

export interface CameraState {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
}

export interface GameConfig {
  tileSize: number;
  mapWidth: number;
  mapHeight: number;
  canvasWidth: number;
  canvasHeight: number;
  playerSpeed: number;
  animationFrameRate: number;
}

export interface InteractionPrompt {
  buildingId: string | null;
  visible: boolean;
  x: number;
  y: number;
}

export const GAME_CONFIG: GameConfig = {
  tileSize: 32,
  mapWidth: 64,
  mapHeight: 48,
  canvasWidth: 1024,
  canvasHeight: 768,
  playerSpeed: 2.5,
  animationFrameRate: 150,
};

export const BUILDINGS: Building[] = [
  {
    id: 'museum',
    name: 'Museum',
    route: '/museum',
    x: 24,
    y: 3,
    width: 16,
    height: 12,
    entrance: { x: 31, y: 14, direction: 'down' },
    collisionBounds: { x: 24, y: 3, width: 16, height: 12 },
    roofColor: '#8B2500',
    wallColor: '#C19A6B',
    accentColor: '#D4A574',
  },
  {
    id: 'laboratory',
    name: 'Laboratory',
    route: '/laboratory',
    x: 46,
    y: 3,
    width: 14,
    height: 11,
    entrance: { x: 52, y: 13, direction: 'down' },
    collisionBounds: { x: 46, y: 3, width: 14, height: 11 },
    roofColor: '#2D4A3E',
    wallColor: '#8FBC8F',
    accentColor: '#98D8A8',
  },
  {
    id: 'library',
    name: 'Library',
    route: '/library',
    x: 4,
    y: 18,
    width: 15,
    height: 13,
    entrance: { x: 11, y: 30, direction: 'down' },
    collisionBounds: { x: 4, y: 18, width: 15, height: 13 },
    roofColor: '#5D3A1A',
    wallColor: '#B8860B',
    accentColor: '#DAA520',
  },
  {
    id: 'town-hall',
    name: 'Town Hall',
    route: '/town-hall',
    x: 45,
    y: 18,
    width: 16,
    height: 14,
    entrance: { x: 52, y: 31, direction: 'down' },
    collisionBounds: { x: 45, y: 18, width: 16, height: 14 },
    roofColor: '#6B1A1A',
    wallColor: '#C49A6C',
    accentColor: '#D4A878',
  },
  {
    id: 'chess-pavilion',
    name: 'Chess Pavilion',
    route: '/arcade',
    x: 6,
    y: 36,
    width: 12,
    height: 10,
    entrance: { x: 11, y: 45, direction: 'down' },
    collisionBounds: { x: 6, y: 36, width: 12, height: 10 },
    roofColor: '#1A3A5C',
    wallColor: '#8B9DC3',
    accentColor: '#A8B8D8',
  },
  {
    id: 'post-office',
    name: 'Post Office',
    route: '/post-office',
    x: 46,
    y: 36,
    width: 14,
    height: 10,
    entrance: { x: 52, y: 45, direction: 'down' },
    collisionBounds: { x: 46, y: 36, width: 14, height: 10 },
    roofColor: '#8B2500',
    wallColor: '#CD853F',
    accentColor: '#DEB887',
  },
];

export const NPCS: NPC[] = [
  { name: 'Lady Yukino', role: 'Librarian', location: 'Library', spriteKey: 'npc_yukino' },
  { name: 'Adol', role: 'Historian', location: 'Museum', spriteKey: 'npc_adol' },
  { name: 'Ronzel', role: 'Postman', location: 'Post Office', spriteKey: 'npc_ronzel' },
  { name: 'Prof. Mirano', role: 'Research and Innovation', location: 'Laboratory', spriteKey: 'npc_mirano' },
  { name: 'Prof. George', role: 'Professor and Academic Mentor', location: 'Library', spriteKey: 'npc_george' },
  { name: 'Principal Toto', role: 'Principal', location: 'Town Hall', spriteKey: 'npc_toto' },
  { name: 'Warlord', role: 'Warlord, Challenges and Strategy', location: 'Chess Pavilion', spriteKey: 'npc_warlord' },
  { name: 'Sana', role: 'Spy, Intelligence and Special Missions', location: 'Undisclosed', spriteKey: 'npc_sana' },
];

export const TILE_PALETTE: Record<TileType, string> = {
  grass: '#4A7C2A',
  dirt: '#8B6914',
  cobblestone: '#9B9B9B',
  water: '#2E86C1',
  bridge: '#8B7355',
  flower_red: '#C0392B',
  flower_yellow: '#F1C40F',
  flower_blue: '#2980B9',
  bush: '#2E6B1E',
  tree_oak: '#2D5016',
  tree_palm: '#2D6B2E',
  fence_h: '#6B4F2A',
  fence_v: '#6B4F2A',
  rock: '#6E6E6E',
  bench: '#8B6914',
  lamp: '#B8860B',
  sign: '#8B6914',
  building_wall: '#C19A6B',
  building_roof: '#8B2500',
  building_door: '#5D3A1A',
  building_window: '#87CEEB',
  plaza: '#C8B8A0',
};