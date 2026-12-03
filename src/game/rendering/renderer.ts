import { GAME_CONFIG, type Tile, type TileType, type Direction, type Building, BUILDINGS, TILE_PALETTE, type NPC } from '@/game/types';
import { TOWN_MAP } from '@/game/map/townMap';

export interface SpriteFrame {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SpriteSheet {
  image: HTMLImageElement | null;
  frames: Record<string, SpriteFrame[]>;
  frameWidth: number;
  frameHeight: number;
  loaded: boolean;
}

const spriteCache = new Map<string, SpriteSheet>();

export function createProceduralSpritesheet(key: string): SpriteSheet {
  if (spriteCache.has(key)) return spriteCache.get(key)!;

  const frameWidth = 32;
  const frameHeight = 48;
  const cols = 4;
  const rows = 4;
  const canvas = document.createElement('canvas');
  canvas.width = frameWidth * cols;
  canvas.height = frameHeight * rows;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const frames: Record<string, SpriteFrame[]> = {
    down: [],
    up: [],
    left: [],
    right: [],
    down_idle: [],
    up_idle: [],
    left_idle: [],
    right_idle: [],
  };

  // Generate a simple character sprite procedurally
  const directions: Direction[] = ['down', 'up', 'left', 'right'];
  const walkFrames = 3;

  directions.forEach((dir, dirIndex) => {
    // Walking frames
    for (let frame = 0; frame < walkFrames; frame++) {
      const x = frame * frameWidth;
      const y = dirIndex * frameHeight;
      drawCharacterFrame(ctx, x, y, frameWidth, frameHeight, dir, frame, key);
      frames[dir].push({ x, y, width: frameWidth, height: frameHeight });
    }
    // Idle frame (first walking frame)
    frames[`${dir}_idle`].push({ x: 0 * frameWidth, y: dirIndex * frameHeight, width: frameWidth, height: frameHeight });
  });

  const sheet: SpriteSheet = {
    image: null,
    frames,
    frameWidth,
    frameHeight,
    loaded: false,
  };

  const img = new Image();
  img.onload = () => { sheet.loaded = true; };
  img.onerror = () => { sheet.loaded = false; };
  sheet.image = img;
  img.src = canvas.toDataURL();

  spriteCache.set(key, sheet);
  return sheet;
}

function drawCharacterFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  direction: Direction,
  frame: number,
  characterType: string
) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const legOffset = frame === 1 ? 2 : frame === 2 ? -1 : 0;
  const armOffset = frame === 1 ? -1 : frame === 2 ? 1 : 0;

  ctx.save();
  ctx.translate(cx, cy);

  // Colors based on character type
  let hairColor = '#1a1a1a';
  let jacketColor = '#8b1a1a';
  let jacketDark = '#5d1010';
  let pantsColor = '#1a1a2e';
  let shoeColor = '#ffffff';
  const skinColor = '#fdbcb4';
  const backpackColor = '#3d2b1f';

  if (characterType === 'npc_yukino') {
    hairColor = '#4a4a4a';
    jacketColor = '#6b4a8a';
    jacketDark = '#4a2d6b';
    pantsColor = '#2d2d4a';
  } else if (characterType === 'npc_adol') {
    hairColor = '#8b5a2b';
    jacketColor = '#5d4e37';
    jacketDark = '#3d2e17';
    pantsColor = '#2d2a25';
  } else if (characterType === 'npc_ronzel') {
    hairColor = '#2d2d2d';
    jacketColor = '#2d5d2d';
    jacketDark = '#1a3d1a';
    pantsColor = '#1a2d1a';
  } else if (characterType === 'npc_mirano') {
    hairColor = '#ffffff';
    jacketColor = '#4a4a6b';
    jacketDark = '#2d2d4a';
    pantsColor = '#1a1a2d';
  } else if (characterType === 'npc_george') {
    hairColor = '#c0c0c0';
    jacketColor = '#5d4a3d';
    jacketDark = '#3d2a1d';
    pantsColor = '#2d2520';
  } else if (characterType === 'npc_toto') {
    hairColor = '#8b4513';
    jacketColor = '#6b3d2d';
    jacketDark = '#4a2d1d';
    pantsColor = '#2d1d15';
  } else if (characterType === 'npc_warlord') {
    hairColor = '#1a1a1a';
    jacketColor = '#4a1a1a';
    jacketDark = '#2d1010';
    pantsColor = '#1a1a1a';
    shoeColor = '#2d2d2d';
  } else if (characterType === 'npc_sana') {
    hairColor = '#2d2d4a';
    jacketColor = '#1a1a3d';
    jacketDark = '#10102d';
    pantsColor = '#1a1a2d';
    shoeColor = '#1a1a1a';
  }

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, h * 0.35, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Feet/Shoes
  ctx.fillStyle = shoeColor;
  if (direction === 'down' || direction === 'up') {
    ctx.fillRect(-6, h * 0.25 + legOffset, 5, 6);
    ctx.fillRect(1, h * 0.25 - legOffset, 5, 6);
  } else {
    ctx.fillRect(-5, h * 0.25, 10, 6);
  }

  // Legs/Pants
  ctx.fillStyle = pantsColor;
  if (direction === 'down' || direction === 'up') {
    ctx.fillRect(-7, h * 0.05 + legOffset, 6, 22);
    ctx.fillRect(1, h * 0.05 - legOffset, 6, 22);
  } else {
    ctx.fillRect(-7, h * 0.05, 14, 22);
  }

  // Body/Jacket
  ctx.fillStyle = jacketColor;
  if (direction === 'down') {
    ctx.fillRect(-9, -h * 0.15, 18, 28);
    // Jacket opening
    ctx.fillStyle = jacketDark;
    ctx.fillRect(-2, -h * 0.1, 4, 20);
  } else if (direction === 'up') {
    ctx.fillRect(-9, -h * 0.15, 18, 28);
    ctx.fillStyle = jacketDark;
    ctx.fillRect(-2, -h * 0.1, 4, 20);
    // Back of jacket
    ctx.fillStyle = '#6b2d2d';
    ctx.fillRect(-9, -h * 0.15, 18, 6);
  } else if (direction === 'left') {
    ctx.fillRect(-10, -h * 0.15, 18, 28);
    ctx.fillStyle = jacketDark;
    ctx.fillRect(-10, -h * 0.1, 6, 20);
  } else {
    ctx.fillRect(-8, -h * 0.15, 18, 28);
    ctx.fillStyle = jacketDark;
    ctx.fillRect(2, -h * 0.1, 6, 20);
  }

  // Backpack (only for player)
  if (characterType === 'player') {
    ctx.fillStyle = backpackColor;
    if (direction === 'down') {
      ctx.fillRect(-11, -h * 0.1, 8, 22);
    } else if (direction === 'up') {
      ctx.fillRect(3, -h * 0.1, 8, 22);
    } else if (direction === 'left') {
      ctx.fillRect(-11, -h * 0.1, 8, 22);
    } else {
      ctx.fillRect(3, -h * 0.1, 8, 22);
    }
  }

  // Arms
  ctx.fillStyle = jacketColor;
  if (direction === 'down' || direction === 'up') {
    ctx.fillRect(-11, -h * 0.1 + armOffset, 4, 18);
    ctx.fillRect(7, -h * 0.1 - armOffset, 4, 18);
  } else if (direction === 'left') {
    ctx.fillRect(-11, -h * 0.1, 4, 18);
    ctx.fillRect(7, -h * 0.1 + armOffset * 2, 4, 18);
  } else {
    ctx.fillRect(-11, -h * 0.1 - armOffset * 2, 4, 18);
    ctx.fillRect(7, -h * 0.1, 4, 18);
  }

  // Hands
  ctx.fillStyle = skinColor;
  if (direction === 'down' || direction === 'up') {
    ctx.fillRect(-11, h * 0.15 + armOffset, 4, 4);
    ctx.fillRect(7, h * 0.15 - armOffset, 4, 4);
  } else if (direction === 'left') {
    ctx.fillRect(-11, h * 0.15, 4, 4);
    ctx.fillRect(7, h * 0.15 + armOffset * 2, 4, 4);
  } else {
    ctx.fillRect(-11, h * 0.15 - armOffset * 2, 4, 4);
    ctx.fillRect(7, h * 0.15, 4, 4);
  }

  // Head
  ctx.fillStyle = skinColor;
  ctx.fillRect(-7, -h * 0.35, 14, 14);

  // Hair
  ctx.fillStyle = hairColor;
  if (direction === 'down') {
    ctx.fillRect(-8, -h * 0.38, 16, 10);
    ctx.fillRect(-7, -h * 0.3, 14, 4);
  } else if (direction === 'up') {
    ctx.fillRect(-8, -h * 0.38, 16, 8);
  } else if (direction === 'left') {
    ctx.fillRect(-8, -h * 0.38, 12, 10);
    ctx.fillRect(-8, -h * 0.3, 8, 4);
  } else {
    ctx.fillRect(-4, -h * 0.38, 12, 10);
    ctx.fillRect(-4, -h * 0.3, 8, 4);
  }

  // Face details (eyes)
  ctx.fillStyle = '#1a1a1a';
  if (direction === 'down') {
    ctx.fillRect(-4, -h * 0.3, 2, 2);
    ctx.fillRect(2, -h * 0.3, 2, 2);
  } else if (direction === 'left') {
    ctx.fillRect(-5, -h * 0.3, 2, 2);
  } else if (direction === 'right') {
    ctx.fillRect(3, -h * 0.3, 2, 2);
  }

  ctx.restore();
}

export function createTileSpritesheet(): SpriteSheet {
  const key = 'tiles';
  if (spriteCache.has(key)) return spriteCache.get(key)!;

  const frameWidth = 32;
  const frameHeight = 32;
  const tileTypes: TileType[] = [
    'grass', 'dirt', 'cobblestone', 'water', 'bridge',
    'flower_red', 'flower_yellow', 'flower_blue',
    'bush', 'tree_oak', 'tree_palm',
    'fence_h', 'fence_v', 'rock', 'bench', 'lamp', 'sign',
    'building_wall', 'building_roof', 'building_door', 'building_window', 'plaza'
  ];

  const cols = tileTypes.length;
  const canvas = document.createElement('canvas');
  canvas.width = frameWidth * cols;
  canvas.height = frameHeight;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const frames: Record<string, SpriteFrame[]> = {};

  tileTypes.forEach((type, index) => {
    const x = index * frameWidth;
    const y = 0;
    drawTileFrame(ctx, x, y, frameWidth, frameHeight, type);
    frames[type] = [{ x, y, width: frameWidth, height: frameHeight }];
  });

  const sheet: SpriteSheet = {
    image: null,
    frames,
    frameWidth,
    frameHeight,
    loaded: false,
  };

  const img = new Image();
  img.onload = () => { sheet.loaded = true; };
  img.onerror = () => { sheet.loaded = false; };
  sheet.image = img;
  img.src = canvas.toDataURL();

  spriteCache.set(key, sheet);
  return sheet;
}

function drawTileFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  type: TileType
) {
  const color = TILE_PALETTE[type] || '#4A7C2A';
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);

  switch (type) {
    case 'grass': {
      // Grass blades
      ctx.fillStyle = '#3d6b1f';
      for (let i = 0; i < 12; i++) {
        const bx = x + Math.random() * w;
        const by = y + Math.random() * h;
        ctx.fillRect(bx, by, 1, Math.random() * 6 + 2);
      }
      break;
    }
    case 'dirt': {
      // Dirt texture
      ctx.fillStyle = '#7a5a12';
      for (let i = 0; i < 20; i++) {
        ctx.fillRect(x + Math.random() * w, y + Math.random() * h, 2, 2);
      }
      break;
    }
    case 'cobblestone': {
      // Cobblestone pattern
      ctx.strokeStyle = '#7a7a7a';
      ctx.lineWidth = 1;
      for (let gy = 0; gy < 4; gy++) {
        for (let gx = 0; gx < 4; gx++) {
          const px = x + gx * 8 + Math.random() * 2;
          const py = y + gy * 8 + Math.random() * 2;
          ctx.strokeRect(px, py, 6 + Math.random() * 2, 6 + Math.random() * 2);
        }
      }
      break;
    }
    case 'water': {
      // Water with waves
      ctx.fillStyle = '#3498db';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#5dade2';
      ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(x, y + 8 + i * 8);
        ctx.bezierCurveTo(x + 8, y + 6 + i * 8, x + 24, y + 10 + i * 8, x + 32, y + 8 + i * 8);
        ctx.stroke();
      }
      break;
    }
    case 'bridge': {
      // Wooden bridge
      ctx.fillStyle = '#8b7355';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#6b5b3d';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(x + 2, y + 4 + i * 7);
        ctx.lineTo(x + 30, y + 4 + i * 7);
        ctx.stroke();
      }
      // Planks
      ctx.strokeStyle = '#5d4a2d';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(x + 4 + i * 6, y + 2);
        ctx.lineTo(x + 4 + i * 6, y + 30);
        ctx.stroke();
      }
      break;
    }
    case 'flower_red': {
      // Red flowers
      ctx.fillStyle = '#c0392b';
      for (let i = 0; i < 4; i++) {
        const fx = x + 4 + (i % 2) * 12;
        const fy = y + 4 + Math.floor(i / 2) * 12;
        drawFlower(ctx, fx, fy, '#c0392b', '#e74c3c');
      }
      break;
    }
    case 'flower_yellow': {
      ctx.fillStyle = '#f1c40f';
      for (let i = 0; i < 4; i++) {
        const fx = x + 4 + (i % 2) * 12;
        const fy = y + 4 + Math.floor(i / 2) * 12;
        drawFlower(ctx, fx, fy, '#f1c40f', '#f39c12');
      }
      break;
    }
    case 'flower_blue': {
      ctx.fillStyle = '#2980b9';
      for (let i = 0; i < 4; i++) {
        const fx = x + 4 + (i % 2) * 12;
        const fy = y + 4 + Math.floor(i / 2) * 12;
        drawFlower(ctx, fx, fy, '#2980b9', '#3498db');
      }
      break;
    }
    case 'bush': {
      ctx.fillStyle = '#1e5b12';
      ctx.beginPath();
      ctx.arc(x + 16, y + 20, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2e6b1e';
      ctx.beginPath();
      ctx.arc(x + 10, y + 18, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 22, y + 18, 10, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'tree_oak': {
      // Trunk
      ctx.fillStyle = '#4a3728';
      ctx.fillRect(x + 12, y + 18, 8, 14);
      // Foliage
      ctx.fillStyle = '#1e5b12';
      ctx.beginPath();
      ctx.arc(x + 16, y + 8, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2d5016';
      ctx.beginPath();
      ctx.arc(x + 8, y + 12, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 24, y + 12, 12, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'tree_palm': {
      // Trunk
      ctx.fillStyle = '#8b7355';
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(x + 13, y + 18 + i * 3, 6, 2);
      }
      // Fronds
      ctx.fillStyle = '#2d6b2e';
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 8);
      ctx.lineTo(x - 4, y + 20);
      ctx.lineTo(x + 4, y + 18);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 8);
      ctx.lineTo(x + 36, y + 20);
      ctx.lineTo(x + 28, y + 18);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 8);
      ctx.lineTo(x + 16, y + 2);
      ctx.lineTo(x + 22, y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 8);
      ctx.lineTo(x + 10, y + 2);
      ctx.lineTo(x + 16, y + 10);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'fence_h': {
      ctx.fillStyle = '#5d4525';
      // Posts
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(x + 2 + i * 8, y + 2, 4, 28);
      }
      // Rails
      ctx.fillRect(x, y + 8, 32, 3);
      ctx.fillRect(x, y + 18, 32, 3);
      break;
    }
    case 'fence_v': {
      ctx.fillStyle = '#5d4525';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(x + 2, y + 2 + i * 8, 28, 4);
      }
      ctx.fillRect(x + 8, y, 3, 32);
      ctx.fillRect(x + 18, y, 3, 32);
      break;
    }
    case 'rock': {
      ctx.fillStyle = '#5e5e5e';
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 4);
      ctx.lineTo(x + 28, y + 10);
      ctx.lineTo(x + 26, y + 26);
      ctx.lineTo(x + 8, y + 28);
      ctx.lineTo(x + 4, y + 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4e4e4e';
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 6);
      ctx.lineTo(x + 24, y + 12);
      ctx.lineTo(x + 22, y + 22);
      ctx.lineTo(x + 10, y + 20);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'bench': {
      ctx.fillStyle = '#6b5525';
      // Seat
      ctx.fillRect(x + 2, y + 10, 28, 6);
      // Legs
      ctx.fillRect(x + 4, y + 16, 4, 16);
      ctx.fillRect(x + 24, y + 16, 4, 16);
      // Back
      ctx.fillRect(x + 2, y + 2, 28, 8);
      break;
    }
    case 'lamp': {
      ctx.fillStyle = '#8b6914';
      // Pole
      ctx.fillRect(x + 14, y + 16, 4, 16);
      // Lamp head
      ctx.fillStyle = '#b8860b';
      ctx.beginPath();
      ctx.arc(x + 16, y + 16, 8, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#fff8dc';
      ctx.beginPath();
      ctx.arc(x + 16, y + 14, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'sign': {
      ctx.fillStyle = '#6b4f2a';
      ctx.fillRect(x + 12, y + 16, 8, 16);
      ctx.fillStyle = '#f5f5dc';
      ctx.fillRect(x + 2, y + 4, 28, 14);
      ctx.strokeStyle = '#6b4f2a';
      ctx.strokeRect(x + 2, y + 4, 28, 14);
      break;
    }
    case 'building_wall': {
      ctx.fillStyle = '#c19a6b';
      ctx.fillRect(x, y, w, h);
      // Brick pattern
      ctx.strokeStyle = '#a67d5a';
      ctx.lineWidth = 1;
      for (let gy = 0; gy < 4; gy++) {
        for (let gx = 0; gx < 4; gx++) {
          const offset = gy % 2 === 0 ? 0 : 4;
          ctx.strokeRect(x + gx * 8 + offset, y + gy * 8, 8, 8);
        }
      }
      break;
    }
    case 'building_roof': {
      // Red tile roof
      ctx.fillStyle = '#8b2500';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#a03000';
      for (let gy = 0; gy < 4; gy++) {
        for (let gx = 0; gx < 8; gx++) {
          ctx.fillRect(x + gx * 4, y + gy * 8, 3, 6);
        }
      }
      break;
    }
    case 'building_door': {
      ctx.fillStyle = '#5d3a1a';
      ctx.fillRect(x + 8, y + 4, 16, 28);
      // Door details
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(x + 10, y + 8, 12, 4);
      ctx.fillRect(x + 10, y + 16, 12, 4);
      ctx.fillRect(x + 10, y + 24, 12, 4);
      // Handle
      ctx.fillStyle = '#b8860b';
      ctx.fillRect(x + 20, y + 16, 3, 6);
      break;
    }
    case 'building_window': {
      ctx.fillStyle = '#1a1a2e';
      ctx.fillRect(x + 4, y + 4, 24, 24);
      // Window frame
      ctx.fillStyle = '#8b6914';
      ctx.fillRect(x + 4, y + 4, 24, 2);
      ctx.fillRect(x + 4, y + 26, 24, 2);
      ctx.fillRect(x + 4, y + 4, 2, 24);
      ctx.fillRect(x + 26, y + 4, 2, 24);
      // Cross
      ctx.fillRect(x + 15, y + 4, 2, 24);
      ctx.fillRect(x + 4, y + 15, 24, 2);
      // Glass reflection
      ctx.fillStyle = '#87ceeb80';
      ctx.fillRect(x + 6, y + 6, 9, 9);
      ctx.fillRect(x + 17, y + 6, 9, 9);
      ctx.fillRect(x + 6, y + 17, 9, 9);
      ctx.fillRect(x + 17, y + 17, 9, 9);
      break;
    }
    case 'plaza': {
      ctx.fillStyle = '#c8b8a0';
      ctx.fillRect(x, y, w, h);
      // Pattern
      ctx.strokeStyle = '#b8a890';
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(x, y + i * 8);
        ctx.lineTo(x + 32, y + i * 8);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + i * 8, y);
        ctx.lineTo(x + i * 8, y + 32);
        ctx.stroke();
      }
      break;
    }
  }
}

function drawFlower(ctx: CanvasRenderingContext2D, x: number, y: number, centerColor: string, petalColor: string) {
  // Stem
  ctx.fillStyle = '#2e6b1e';
  ctx.fillRect(x + 3, y + 8, 2, 8);
  // Petals
  ctx.fillStyle = petalColor;
  ctx.beginPath();
  ctx.arc(x + 4, y + 4, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 8, y + 8, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + 8, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 4, y + 12, 4, 0, Math.PI * 2);
  ctx.fill();
  // Center
  ctx.fillStyle = centerColor;
  ctx.beginPath();
  ctx.arc(x + 4, y + 8, 2, 0, Math.PI * 2);
  ctx.fill();
}

export function createBuildingSpritesheet(building: Building): SpriteSheet {
  const key = `building_${building.id}`;
  if (spriteCache.has(key)) return spriteCache.get(key)!;

  const tw = GAME_CONFIG.tileSize;
  const bw = building.width * tw;
  const bh = building.height * tw;
  const canvas = document.createElement('canvas');
  canvas.width = bw;
  canvas.height = bh;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Draw building
  // Base wall
  ctx.fillStyle = building.wallColor;
  ctx.fillRect(0, tw, bw, bh - tw);

  // Roof
  ctx.fillStyle = building.roofColor;
  ctx.fillRect(0, 0, bw, tw);

  // Roof tiles pattern
  ctx.fillStyle = '#a03000';
  for (let gy = 0; gy < 1; gy++) {
    for (let gx = 0; gx < building.width * 2; gx++) {
      ctx.fillRect(gx * 16, gy * 16, 14, 10);
    }
  }

  // Windows
  const windowColor = '#87ceeb';
  const windowFrame = '#8b6914';
  for (let wx = 1; wx < building.width - 1; wx++) {
    for (let wy = 1; wy < building.height - 2; wy++) {
      if ((wx + wy) % 2 === 0) {
        const px = wx * tw + 4;
        const py = wy * tw + tw + 4;
        ctx.fillStyle = windowFrame;
        ctx.fillRect(px, py, tw - 8, tw - 8);
        ctx.fillStyle = windowColor;
        ctx.fillRect(px + 2, py + 2, tw - 12, tw - 12);
        // Cross
        ctx.fillStyle = windowFrame;
        ctx.fillRect(px + (tw - 8) / 2 - 1, py + 2, 2, tw - 12);
        ctx.fillRect(px + 2, py + (tw - 8) / 2 - 1, tw - 12, 2);
      }
    }
  }

  // Door
  const doorX = Math.floor(building.width / 2) * tw;
  const doorY = (building.height - 1) * tw;
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(doorX + 4, doorY, tw - 8, tw);
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(doorX + 8, doorY + 4, tw - 16, 4);
  ctx.fillRect(doorX + 8, doorY + 12, tw - 16, 4);
  ctx.fillRect(doorX + 8, doorY + 20, tw - 16, 4);
  ctx.fillStyle = '#b8860b';
  ctx.fillRect(doorX + tw - 12, doorY + 12, 4, 8);

  // Building accent details
  ctx.fillStyle = building.accentColor;
  // Corners
  ctx.fillRect(0, tw, 4, bh - tw * 2);
  ctx.fillRect(bw - 4, tw, 4, bh - tw * 2);
  ctx.fillRect(0, tw, bw, 4);
  ctx.fillRect(0, bh - tw, bw, 4);

  const sheet: SpriteSheet = {
    image: null,
    frames: { default: [{ x: 0, y: 0, width: bw, height: bh }] },
    frameWidth: bw,
    frameHeight: bh,
    loaded: false,
  };

  const img = new Image();
  img.onload = () => { sheet.loaded = true; };
  img.onerror = () => { sheet.loaded = false; };
  sheet.image = img;
  img.src = canvas.toDataURL();

  spriteCache.set(key, sheet);
  return sheet;
}

export function getTileSprite(type: TileType): SpriteFrame {
  const sheet = createTileSpritesheet();
  const frames = sheet.frames[type] || sheet.frames.grass;
  return frames[0];
}

export function getBuildingSprite(building: Building): SpriteFrame {
  const sheet = createBuildingSpritesheet(building);
  return sheet.frames.default[0];
}

export function getPlayerSprite(direction: Direction, isMoving: boolean, frame: number): SpriteFrame {
  const sheet = createProceduralSpritesheet('player');
  const key = isMoving ? direction : `${direction}_idle`;
  const frames = sheet.frames[key] || sheet.frames.down_idle;
  return frames[frame % frames.length];
}

export function getNPCSprite(npcKey: string, direction: Direction, isMoving: boolean, frame: number): SpriteFrame {
  const sheet = createProceduralSpritesheet(npcKey);
  const key = isMoving ? direction : `${direction}_idle`;
  const frames = sheet.frames[key] || sheet.frames.down_idle;
  return frames[frame % frames.length];
}

export function renderMap(
  ctx: CanvasRenderingContext2D,
  map: Tile[][],
  cameraX: number,
  cameraY: number,
  canvasWidth: number,
  canvasHeight: number,
  tileSize: number
) {
  const startTileX = Math.floor(cameraX / tileSize);
  const startTileY = Math.floor(cameraY / tileSize);
  const endTileX = Math.min(map[0].length, startTileX + Math.ceil(canvasWidth / tileSize) + 2);
  const endTileY = Math.min(map.length, startTileY + Math.ceil(canvasHeight / tileSize) + 2);

  const layers: Tile['layer'][] = ['ground', 'ground_decoration', 'collision', 'above'];

  layers.forEach(layer => {
    for (let y = startTileY; y < endTileY; y++) {
      for (let x = startTileX; x < endTileX; x++) {
        const tile = map[y][x];
        if (tile.layer !== layer) continue;

        const screenX = x * tileSize - cameraX;
        const screenY = y * tileSize - cameraY;

        const sprite = getTileSprite(tile.type);
        const sheet = createTileSpritesheet();
        if (sheet.image && sheet.loaded) {
          ctx.drawImage(
            sheet.image,
            sprite.x, sprite.y, sprite.width, sprite.height,
            screenX, screenY, tileSize, tileSize
          );
        } else {
          // Fallback
          ctx.fillStyle = TILE_PALETTE[tile.type] || '#4A7C2A';
          ctx.fillRect(screenX, screenY, tileSize, tileSize);
        }
      }
    }
  });
}

export function renderBuildings(
  ctx: CanvasRenderingContext2D,
  buildings: Building[],
  cameraX: number,
  cameraY: number,
  tileSize: number
) {
  buildings.forEach(building => {
    const sprite = getBuildingSprite(building);
    const sheet = spriteCache.get(`building_${building.id}`);
    if (sheet?.image && sheet.loaded) {
      const screenX = building.x * tileSize - cameraX;
      const screenY = building.y * tileSize - cameraY;
      ctx.drawImage(
        sheet.image,
        0, 0, sprite.width, sprite.height,
        screenX, screenY, sprite.width, sprite.height
      );
    }
  });
}

export function renderPlayer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  direction: Direction,
  isMoving: boolean,
  animationFrame: number,
  cameraX: number,
  cameraY: number,
  tileSize: number
) {
  const sprite = getPlayerSprite(direction, isMoving, animationFrame);
  const sheet = createProceduralSpritesheet('player');
  if (sheet.image && sheet.loaded) {
    const screenX = x * tileSize - cameraX - (sprite.width - tileSize) / 2;
    const screenY = y * tileSize - cameraY - (sprite.height - tileSize);
    ctx.drawImage(
      sheet.image,
      sprite.x, sprite.y, sprite.width, sprite.height,
      screenX, screenY, sprite.width, sprite.height
    );
  }
}

export function renderNPCs(
  ctx: CanvasRenderingContext2D,
  npcs: NPC[],
  cameraX: number,
  cameraY: number,
  tileSize: number
) {
  // For Phase 1, NPCs are static - just render them at their building locations
  const buildingMap = new Map(BUILDINGS.map(b => [b.id, b]));

  npcs.forEach((npc, index) => {
    if (npc.location === 'Undisclosed') return; // Sana is hidden

    const building = buildingMap.get(npc.location.toLowerCase().replace(' ', '-'));
    if (!building) return;

    // Use stable offsets so NPCs do not jump on every animation frame.
    const npcX = building.entrance.x + ((index % 3) - 1) * 0.35;
    const npcY = building.entrance.y - 2;

    const sprite = getNPCSprite(npc.spriteKey, 'down', false, 0);
    const sheet = createProceduralSpritesheet(npc.spriteKey);
    if (sheet.image && sheet.loaded) {
      const screenX = npcX * tileSize - cameraX - (sprite.width - tileSize) / 2;
      const screenY = npcY * tileSize - cameraY - (sprite.height - tileSize);
      ctx.drawImage(
        sheet.image,
        sprite.x, sprite.y, sprite.width, sprite.height,
        screenX, screenY, sprite.width, sprite.height
      );

      // Name label
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.font = '10px monospace';
      const textWidth = ctx.measureText(npc.name).width;
      ctx.fillRect(screenX - 2, screenY - 18, textWidth + 4, 14);
      ctx.fillStyle = '#fff';
      ctx.fillText(npc.name, screenX, screenY - 6);
    }
  });
}

export function renderInteractionPrompt(
  ctx: CanvasRenderingContext2D,
  prompt: { buildingId: string | null; visible: boolean; x: number; y: number },
  cameraX: number,
  cameraY: number,
  tileSize: number
) {
  if (!prompt.visible || !prompt.buildingId) return;

  const building = BUILDINGS.find(b => b.id === prompt.buildingId);
  if (!building) return;

  const screenX = prompt.x * tileSize - cameraX;
  const screenY = prompt.y * tileSize - cameraY - 40;

  const text = `E — Enter ${building.name}`;
  ctx.font = '11px monospace';
  const textWidth = ctx.measureText(text).width;
  const padding = 8;
  const boxWidth = textWidth + padding * 2;
  const boxHeight = 20;

  // Background
  ctx.fillStyle = 'rgba(13, 10, 14, 0.95)';
  ctx.strokeStyle = '#edb7d2';
  ctx.lineWidth = 2;
  const boxX = screenX - boxWidth / 2;
  const boxY = screenY - boxHeight / 2;
  ctx.fillRect(boxX, boxY, boxWidth, boxHeight);
  ctx.strokeRect(boxX, boxY, boxWidth, boxHeight);

  // Corner accents
  ctx.fillStyle = '#edb7d2';
  const accentSize = 4;
  ctx.fillRect(boxX - 1, boxY - 1, accentSize, accentSize);
  ctx.fillRect(boxX + boxWidth - accentSize + 1, boxY - 1, accentSize, accentSize);
  ctx.fillRect(boxX - 1, boxY + boxHeight - accentSize + 1, accentSize, accentSize);
  ctx.fillRect(boxX + boxWidth - accentSize + 1, boxY + boxHeight - accentSize + 1, accentSize, accentSize);

  // Text
  ctx.fillStyle = '#edb7d2';
  ctx.fillText(text, screenX - textWidth / 2, screenY + 3);
}