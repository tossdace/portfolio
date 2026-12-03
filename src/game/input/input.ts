import { type Direction } from '@/game/types';
import { COLLISION_MAP } from '@/game/map/townMap';

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  interact: boolean;
  menu: boolean;
}

export interface GameInput {
  state: InputState;
  enabled: boolean;
  attach: (canvas?: HTMLCanvasElement) => void;
  detach: () => void;
  setEnabled: (enabled: boolean) => void;
  setDirection: (direction: Direction, pressed: boolean) => void;
  setInteract: (pressed: boolean) => void;
  getMovementVector: () => { x: number; y: number };
  wasInteractPressed: () => boolean;
  consumeInteract: () => void;
  wasMenuPressed: () => boolean;
  consumeMenu: () => void;
}

const KEY_MAP: Record<string, keyof InputState> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
  KeyE: 'interact',
  Enter: 'interact',
  Escape: 'menu',
};

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target.matches('input, textarea, select, [contenteditable="true"]');
}

export function createInputSystem(): GameInput {
  const state: InputState = {
    up: false,
    down: false,
    left: false,
    right: false,
    interact: false,
    menu: false,
  };

  const pressedKeys = new Set<string>();
  const touchDirections = new Set<Direction>();
  let touchInteractPressed = false;
  let attached = false;

  const syncState = () => {
    const has = (code: string) => pressedKeys.has(code);
    state.up = has('ArrowUp') || has('KeyW') || touchDirections.has('up');
    state.down = has('ArrowDown') || has('KeyS') || touchDirections.has('down');
    state.left = has('ArrowLeft') || has('KeyA') || touchDirections.has('left');
    state.right = has('ArrowRight') || has('KeyD') || touchDirections.has('right');
    state.interact = touchInteractPressed || has('KeyE') || has('Enter');
  };

  const reset = () => {
    pressedKeys.clear();
    touchDirections.clear();
    touchInteractPressed = false;
    state.up = false;
    state.down = false;
    state.left = false;
    state.right = false;
    state.interact = false;
    state.menu = false;
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (!input.enabled || isEditableTarget(event.target)) return;
    const action = KEY_MAP[event.code];
    if (!action) return;

    if (pressedKeys.has(event.code)) {
      event.preventDefault();
      return;
    }

    pressedKeys.add(event.code);
    if (action === 'menu') {
      state.menu = true;
    } else {
      syncState();
    }
    event.preventDefault();
  };

  const onKeyUp = (event: KeyboardEvent) => {
    const action = KEY_MAP[event.code];
    if (!action) return;
    pressedKeys.delete(event.code);
    if (action === 'menu') {
      state.menu = false;
    } else {
      syncState();
    }
  };

  const onBlur = () => reset();

  const input: GameInput = {
    state,
    enabled: true,
    attach: () => {
      if (attached) return;
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', onBlur);
      attached = true;
    },
    detach: () => {
      if (!attached) return;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      reset();
      attached = false;
    },
    setEnabled: (enabled) => {
      input.enabled = enabled;
      if (!enabled) reset();
    },
    setDirection: (direction, pressed) => {
      if (!input.enabled) return;
      if (pressed) touchDirections.add(direction);
      else touchDirections.delete(direction);
      syncState();
    },
    setInteract: (pressed) => {
      if (!input.enabled) return;
      touchInteractPressed = pressed;
      syncState();
    },
    getMovementVector: () => {
      let x = (state.right ? 1 : 0) - (state.left ? 1 : 0);
      let y = (state.down ? 1 : 0) - (state.up ? 1 : 0);
      if (x !== 0 && y !== 0) {
        const diagonalScale = 1 / Math.sqrt(2);
        x *= diagonalScale;
        y *= diagonalScale;
      }
      return { x, y };
    },
    wasInteractPressed: () => state.interact,
    consumeInteract: () => {
      touchInteractPressed = false;
      pressedKeys.delete('KeyE');
      pressedKeys.delete('Enter');
      syncState();
    },
    wasMenuPressed: () => state.menu,
    consumeMenu: () => {
      state.menu = false;
      pressedKeys.delete('Escape');
    },
  };

  return input;
}

export function checkCollision(
  x: number,
  y: number,
  width: number,
  height: number,
  collisionMap: boolean[][] = COLLISION_MAP
): boolean {
  const mapHeight = collisionMap.length;
  const mapWidth = collisionMap[0]?.length ?? 0;
  if (mapWidth === 0 || mapHeight === 0) return true;

  const startX = Math.floor(x);
  const startY = Math.floor(y);
  const endX = Math.floor(x + width - 0.001);
  const endY = Math.floor(y + height - 0.001);

  for (let tileY = startY; tileY <= endY; tileY += 1) {
    for (let tileX = startX; tileX <= endX; tileX += 1) {
      if (
        tileX < 0 ||
        tileY < 0 ||
        tileX >= mapWidth ||
        tileY >= mapHeight ||
        collisionMap[tileY][tileX]
      ) {
        return true;
      }
    }
  }
  return false;
}

export function tryMove(
  currentX: number,
  currentY: number,
  dx: number,
  dy: number,
  speed: number,
  collisionMap: boolean[][] = COLLISION_MAP,
  playerWidth = 0.6,
  playerHeight = 0.75
): { x: number; y: number } {
  const collisionXOffset = (1 - playerWidth) / 2;
  const nextX = currentX + dx * speed;
  const nextY = currentY + dy * speed;
  let finalX = currentX;
  let finalY = currentY;

  if (!checkCollision(
    nextX + collisionXOffset,
    currentY - playerHeight,
    playerWidth,
    playerHeight,
    collisionMap
  )) {
    finalX = nextX;
  }

  if (!checkCollision(
    finalX + collisionXOffset,
    nextY - playerHeight,
    playerWidth,
    playerHeight,
    collisionMap
  )) {
    finalY = nextY;
  }

  return { x: finalX, y: finalY };
}

export function updateCamera(
  camera: { x: number; y: number; targetX: number; targetY: number },
  playerX: number,
  playerY: number,
  canvasWidth: number,
  canvasHeight: number,
  tileSize: number,
  mapWidth: number,
  mapHeight: number,
  lerpFactor = 0.15
) {
  const worldWidth = mapWidth * tileSize;
  const worldHeight = mapHeight * tileSize;
  const maxX = Math.max(0, worldWidth - canvasWidth);
  const maxY = Math.max(0, worldHeight - canvasHeight);

  camera.targetX = Math.max(0, Math.min(playerX * tileSize - canvasWidth / 2, maxX));
  camera.targetY = Math.max(0, Math.min(playerY * tileSize - canvasHeight / 2, maxY));

  const factor = Math.max(0, Math.min(1, lerpFactor));
  camera.x += (camera.targetX - camera.x) * factor;
  camera.y += (camera.targetY - camera.y) * factor;
  camera.x = Math.max(0, Math.min(camera.x, maxX));
  camera.y = Math.max(0, Math.min(camera.y, maxY));
}

export function getDirectionFromMovement(
  dx: number,
  dy: number,
  currentDirection: Direction
): Direction {
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  if (dy !== 0) return dy > 0 ? 'down' : 'up';
  return currentDirection;
}

export function checkBuildingInteraction(
  playerX: number,
  playerY: number,
  buildings: import('@/game/types').Building[]
): import('@/game/types').Building | null {
  const interactionRange = 1.35;

  for (const building of buildings) {
    const distanceX = Math.abs(playerX - building.entrance.x);
    const distanceY = Math.abs(playerY - building.entrance.y);
    if (distanceX > interactionRange || distanceY > interactionRange) continue;

    if (building.entrance.direction === 'up' && playerY > building.entrance.y - 1 && playerY < building.entrance.y + 2) {
      return building;
    }
    if (building.entrance.direction === 'down' && playerY < building.entrance.y + 1 && playerY > building.entrance.y - 2) {
      return building;
    }
    if (building.entrance.direction === 'left' && playerX > building.entrance.x - 1 && playerX < building.entrance.x + 2) {
      return building;
    }
    if (building.entrance.direction === 'right' && playerX < building.entrance.x + 1 && playerX > building.entrance.x - 2) {
      return building;
    }
  }
  return null;
}
