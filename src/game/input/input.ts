import { type Direction, GAME_CONFIG } from '@/game/types';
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
  keysPressed: Set<string>;
  touchState: TouchState;
  enabled: boolean;
  attach: (canvas: HTMLCanvasElement) => void;
  detach: () => void;
  setEnabled: (enabled: boolean) => void;
  getMovementVector: () => { x: number; y: number };
  wasInteractPressed: () => boolean;
  consumeInteract: () => void;
  wasMenuPressed: () => boolean;
  consumeMenu: () => void;
}

export interface TouchState {
  active: boolean;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  joystickX: number;
  joystickY: number;
  interactPressed: boolean;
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

export function createInputSystem(): GameInput {
  const input: GameInput = {
    state: {
      up: false,
      down: false,
      left: false,
      right: false,
      interact: false,
      menu: false,
    },
    keysPressed: new Set(),
    touchState: {
      active: false,
      startX: 0,
      startY: 0,
      currentX: 0,
      currentY: 0,
      joystickX: 0,
      joystickY: 0,
      interactPressed: false,
    },
    enabled: true,
    attach: () => {},
    detach: () => {},
    setEnabled: () => {},
    getMovementVector: () => ({ x: 0, y: 0 }),
    wasInteractPressed: () => false,
    consumeInteract: () => {},
    wasMenuPressed: () => false,
    consumeMenu: () => {},
  };

  function handleKeyDown(e: KeyboardEvent) {
    if (!input.enabled) return;
    const action = KEY_MAP[e.code];
    if (action) {
      e.preventDefault();
      input.state[action] = true;
      input.keysPressed.add(e.code);
    }
    // Prevent scrolling with arrow keys and WASD
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
      e.preventDefault();
    }
  }

  function handleKeyUp(e: KeyboardEvent) {
    if (!input.enabled) return;
    const action = KEY_MAP[e.code];
    if (action) {
      input.state[action] = false;
      input.keysPressed.delete(e.code);
    }
  }

  function handleBlur() {
    // Reset all keys on blur to prevent stuck keys
    Object.keys(input.state).forEach(key => {
      input.state[key as keyof InputState] = false;
    });
    input.keysPressed.clear();
  }

  function handleTouchStart(e: TouchEvent) {
    if (!input.enabled) return;
    const touch = e.touches[0];
    input.touchState.active = true;
    input.touchState.startX = touch.clientX;
    input.touchState.startY = touch.clientY;
    input.touchState.currentX = touch.clientX;
    input.touchState.currentY = touch.clientY;
    // Check if touch is in interaction button area (bottom right)
    const rect = (e.target as HTMLElement).getBoundingClientRect?.() || { width: window.innerWidth, height: window.innerHeight };
    const interactButtonSize = 80;
    if (touch.clientX > rect.width - interactButtonSize - 20 && touch.clientY > rect.height - interactButtonSize - 20) {
      input.touchState.interactPressed = true;
      input.state.interact = true;
    }
    e.preventDefault();
  }

  function handleTouchMove(e: TouchEvent) {
    if (!input.enabled || !input.touchState.active) return;
    const touch = e.touches[0];
    input.touchState.currentX = touch.clientX;
    input.touchState.currentY = touch.clientY;

    const dx = touch.clientX - input.touchState.startX;
    const dy = touch.clientY - input.touchState.startY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const deadZone = 20;

    if (distance > deadZone) {
      const angle = Math.atan2(dy, dx);
      input.touchState.joystickX = Math.cos(angle);
      input.touchState.joystickY = Math.sin(angle);

      // Update input state based on joystick
      input.state.left = input.touchState.joystickX < -0.5;
      input.state.right = input.touchState.joystickX > 0.5;
      input.state.up = input.touchState.joystickY < -0.5;
      input.state.down = input.touchState.joystickY > 0.5;
    } else {
      input.state.up = false;
      input.state.down = false;
      input.state.left = false;
      input.state.right = false;
      input.touchState.joystickX = 0;
      input.touchState.joystickY = 0;
    }
    e.preventDefault();
  }

  function handleTouchEnd(e: TouchEvent) {
    if (!input.enabled) return;
    input.touchState.active = false;
    input.touchState.joystickX = 0;
    input.touchState.joystickY = 0;
    input.state.up = false;
    input.state.down = false;
    input.state.left = false;
    input.state.right = false;
    if (input.touchState.interactPressed) {
      input.touchState.interactPressed = false;
      input.state.interact = false;
    }
  }

  function handleTouchCancel(e: TouchEvent) {
    handleTouchEnd(e);
  }

  function attach(canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvas.addEventListener('touchend', handleTouchEnd);
    canvas.addEventListener('touchcancel', handleTouchCancel);
  }

  function detach() {
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
    window.removeEventListener('blur', handleBlur);
    // Note: canvas listeners would need the canvas reference to remove
  }

  function setEnabled(enabled: boolean) {
    input.enabled = enabled;
    if (!enabled) {
      Object.keys(input.state).forEach(key => {
        input.state[key as keyof InputState] = false;
      });
    }
  }

  function getMovementVector(): { x: number; y: number } {
    let x = 0;
    let y = 0;
    if (input.state.left) x -= 1;
    if (input.state.right) x += 1;
    if (input.state.up) y -= 1;
    if (input.state.down) y += 1;

    // Normalize diagonal movement
    if (x !== 0 && y !== 0) {
      const factor = 1 / Math.sqrt(2);
      x *= factor;
      y *= factor;
    }

    return { x, y };
  }

  function wasInteractPressed(): boolean {
    return input.state.interact;
  }

  function consumeInteract() {
    input.state.interact = false;
  }

  function wasMenuPressed(): boolean {
    return input.state.menu;
  }

  function consumeMenu() {
    input.state.menu = false;
  }

  return {
    ...input,
    attach,
    detach,
    setEnabled,
    getMovementVector,
    wasInteractPressed,
    consumeInteract,
    wasMenuPressed,
    consumeMenu,
  };
}

export function checkCollision(
  x: number,
  y: number,
  width: number,
  height: number,
  collisionMap: boolean[][] = COLLISION_MAP
): boolean {
  const mapHeight = collisionMap.length;
  const mapWidth = collisionMap[0]?.length || 0;

  const startX = Math.floor(x);
  const startY = Math.floor(y);
  const endX = Math.floor(x + width - 0.01);
  const endY = Math.floor(y + height - 0.01);

  for (let cy = startY; cy <= endY; cy++) {
    for (let cx = startX; cx <= endX; cx++) {
      if (cy < 0 || cy >= mapHeight || cx < 0 || cx >= mapWidth) {
        return true; // Out of bounds = collision
      }
      if (collisionMap[cy][cx]) {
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
  playerWidth: number = 0.6,
  playerHeight: number = 0.75
): { x: number; y: number } {
  const newX = currentX + dx * speed;
  const newY = currentY + dy * speed;

  // Player collision box (centered on tile, smaller than tile)
  const colX = newX - playerWidth / 2;
  const colY = newY - playerHeight;

  // Try X movement first
  let finalX = currentX;
  if (!checkCollision(colX, currentY - playerHeight, playerWidth, playerHeight, collisionMap)) {
    finalX = newX;
  }

  // Try Y movement
  let finalY = currentY;
  if (!checkCollision(finalX - playerWidth / 2, newY - playerHeight, playerWidth, playerHeight, collisionMap)) {
    finalY = newY;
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
  mapHeight: number
) {
  const worldWidth = mapWidth * tileSize;
  const worldHeight = mapHeight * tileSize;

  camera.targetX = playerX * tileSize - canvasWidth / 2;
  camera.targetY = playerY * tileSize - canvasHeight / 2;

  // Clamp to world bounds
  camera.targetX = Math.max(0, Math.min(camera.targetX, worldWidth - canvasWidth));
  camera.targetY = Math.max(0, Math.min(camera.targetY, worldHeight - canvasHeight));

  // Smooth follow
  const lerpFactor = 0.15;
  camera.x += (camera.targetX - camera.x) * lerpFactor;
  camera.y += (camera.targetY - camera.y) * lerpFactor;

  // Clamp actual camera
  camera.x = Math.max(0, Math.min(camera.x, worldWidth - canvasWidth));
  camera.y = Math.max(0, Math.min(camera.y, worldHeight - canvasHeight));
}

export function getDirectionFromMovement(dx: number, dy: number, currentDirection: Direction): Direction {
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx > 0 ? 'right' : 'left';
  } else if (dy !== 0) {
    return dy > 0 ? 'down' : 'up';
  }
  return currentDirection;
}

export function checkBuildingInteraction(
  playerX: number,
  playerY: number,
  buildings: import('@/game/types').Building[]
): import('@/game/types').Building | null {
  const interactionRange = 1.5; // tiles

  for (const building of buildings) {
    const entranceX = building.entrance.x;
    const entranceY = building.entrance.y;

    const distX = Math.abs(playerX - entranceX);
    const distY = Math.abs(playerY - entranceY);

    // Check if player is near entrance and facing the right direction
    if (distX <= interactionRange && distY <= interactionRange) {
      // Additional check: player should be in front of the door
      if (building.entrance.direction === 'down' && playerY < entranceY + 1 && playerY > entranceY - 2) {
        return building;
      }
      if (building.entrance.direction === 'up' && playerY > entranceY - 1 && playerY < entranceY + 2) {
        return building;
      }
      if (building.entrance.direction === 'left' && playerX > entranceX - 1 && playerX < entranceX + 2) {
        return building;
      }
      if (building.entrance.direction === 'right' && playerX < entranceX + 1 && playerX > entranceX - 2) {
        return building;
      }
    }
  }
  return null;
}