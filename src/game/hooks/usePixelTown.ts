'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { Building, CameraState, Direction, PlayerState } from '@/game/types';
import { BUILDINGS, GAME_CONFIG, NPCS } from '@/game/types';
import { TOWN_MAP } from '@/game/map/townMap';
import {
  checkBuildingInteraction,
  createInputSystem,
  getDirectionFromMovement,
  tryMove,
  updateCamera,
} from '@/game/input/input';
import {
  renderBuildings,
  renderInteractionPrompt,
  renderMap,
  renderNPCs,
  renderPlayer,
} from '@/game/rendering/renderer';

export interface UsePixelTownReturn {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  currentBuilding: Building | null;
  isMobile: boolean;
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
  setDirection: (direction: Direction, pressed: boolean) => void;
  setInteractPressed: (pressed: boolean) => void;
  handleCanvasClick: (clientX: number, clientY: number) => void;
}

interface ViewSize {
  width: number;
  height: number;
  dpr: number;
}

const INITIAL_PLAYER: PlayerState = {
  x: 32,
  y: 40,
  direction: 'down',
  isMoving: false,
  animationFrame: 0,
  animationTimer: 0,
};

export function usePixelTown(onNavigate: (route: string) => void): UsePixelTownReturn {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playerRef = useRef<PlayerState>({ ...INITIAL_PLAYER });
  const cameraRef = useRef<CameraState>({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const viewSizeRef = useRef<ViewSize>({
    width: GAME_CONFIG.canvasWidth,
    height: GAME_CONFIG.canvasHeight,
    dpr: 1,
  });
  const inputRef = useRef<ReturnType<typeof createInputSystem> | null>(null);
  const navigateRef = useRef(onNavigate);
  const menuOpenRef = useRef(false);
  const currentBuildingRef = useRef<Building | null>(null);
  const reducedMotionRef = useRef(false);
  const cameraInitializedRef = useRef(false);

  navigateRef.current = onNavigate;

  const [currentBuilding, setCurrentBuilding] = useState<Building | null>(null);
  const [menuOpenState, setMenuOpenState] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const setMenuOpen = useCallback((open: boolean) => {
    menuOpenRef.current = open;
    setMenuOpenState(open);
  }, []);

  const setDirection = useCallback((direction: Direction, pressed: boolean) => {
    inputRef.current?.setDirection(direction, pressed);
  }, []);

  const setInteractPressed = useCallback((pressed: boolean) => {
    inputRef.current?.setInteract(pressed);
  }, []);

  const handleCanvasClick = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const view = viewSizeRef.current;
    if (rect.width <= 0 || rect.height <= 0) return;

    const worldX = ((clientX - rect.left) / rect.width) * view.width + cameraRef.current.x;
    const worldY = ((clientY - rect.top) / rect.height) * view.height + cameraRef.current.y;
    const tileX = worldX / GAME_CONFIG.tileSize;
    const tileY = worldY / GAME_CONFIG.tileSize;

    const building = BUILDINGS.find((item) => {
      const bounds = item.collisionBounds;
      return (
        tileX >= bounds.x &&
        tileX <= bounds.x + bounds.width &&
        tileY >= bounds.y &&
        tileY <= bounds.y + bounds.height
      );
    });

    if (building) navigateRef.current(building.route);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext('2d');
    if (!context) return;

    let frameId = 0;
    let lastTime = performance.now();
    let running = true;

    context.imageSmoothingEnabled = false;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mediaQuery.matches;
    const onReducedMotionChange = (event: MediaQueryListEvent) => {
      reducedMotionRef.current = event.matches;
    };
    mediaQuery.addEventListener('change', onReducedMotionChange);

    const updateMobile = () => {
      const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
      setIsMobile(window.innerWidth <= 768 || coarsePointer);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width || GAME_CONFIG.canvasWidth));
      const height = Math.max(1, Math.round(rect.height || GAME_CONFIG.canvasHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewSizeRef.current = { width, height, dpr };

      const pixelWidth = Math.round(width * dpr);
      const pixelHeight = Math.round(height * dpr);
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;

      if (!cameraInitializedRef.current) {
        updateCamera(
          cameraRef.current,
          playerRef.current.x,
          playerRef.current.y,
          width,
          height,
          GAME_CONFIG.tileSize,
          GAME_CONFIG.mapWidth,
          GAME_CONFIG.mapHeight,
          1
        );
        cameraInitializedRef.current = true;
      }
    };

    resize();
    updateMobile();

    const observer = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(resize)
      : null;
    observer?.observe(canvas.parentElement || canvas);
    window.addEventListener('resize', resize);
    window.addEventListener('resize', updateMobile);

    const input = createInputSystem();
    inputRef.current = input;
    input.attach(canvas);

    const setNearbyBuilding = (building: Building | null) => {
      const previousId = currentBuildingRef.current?.id ?? null;
      const nextId = building?.id ?? null;
      if (previousId === nextId) return;
      currentBuildingRef.current = building;
      setCurrentBuilding(building);
    };

    const draw = () => {
      const view = viewSizeRef.current;
      const player = playerRef.current;
      const camera = cameraRef.current;

      context.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
      context.imageSmoothingEnabled = false;
      context.clearRect(0, 0, view.width, view.height);

      renderMap(context, TOWN_MAP, camera.x, camera.y, view.width, view.height, GAME_CONFIG.tileSize);
      renderBuildings(context, BUILDINGS, camera.x, camera.y, GAME_CONFIG.tileSize);
      renderNPCs(context, NPCS, camera.x, camera.y, GAME_CONFIG.tileSize);
      renderPlayer(
        context,
        player.x,
        player.y,
        player.direction,
        reducedMotionRef.current ? false : player.isMoving,
        player.animationFrame,
        camera.x,
        camera.y,
        GAME_CONFIG.tileSize
      );

      const building = currentBuildingRef.current;
      if (building) {
        renderInteractionPrompt(
          context,
          {
            buildingId: building.id,
            visible: true,
            x: building.entrance.x,
            y: building.entrance.y - 1.5,
          },
          camera.x,
          camera.y,
          GAME_CONFIG.tileSize
        );
      }
    };

    const stopLoop = () => {
      if (frameId !== 0) {
        cancelAnimationFrame(frameId);
        frameId = 0;
      }
    };

    const loop = (time: number) => {
      if (!running || document.hidden) {
        frameId = 0;
        return;
      }

      const deltaTime = Math.min(50, Math.max(0, time - lastTime));
      lastTime = time;

      if (input.wasMenuPressed()) {
        input.consumeMenu();
        setMenuOpen(!menuOpenRef.current);
      }

      const player = playerRef.current;
      if (!menuOpenRef.current && input.enabled) {
        const movement = input.getMovementVector();

        if (movement.x !== 0 || movement.y !== 0) {
          const speed = GAME_CONFIG.playerSpeed * (deltaTime / 16.67);
          const next = tryMove(
            player.x,
            player.y,
            movement.x,
            movement.y,
            speed,
            undefined,
            0.6,
            0.75
          );

          player.x = next.x;
          player.y = next.y;
          player.direction = getDirectionFromMovement(movement.x, movement.y, player.direction);
          player.isMoving = true;
          player.animationTimer += deltaTime;
          player.animationFrame =
            Math.floor(player.animationTimer / GAME_CONFIG.animationFrameRate) % 3;
        } else {
          player.isMoving = false;
          player.animationFrame = 0;
          player.animationTimer = 0;
        }
      } else {
        player.isMoving = false;
      }

      const nearbyBuilding = checkBuildingInteraction(player.x, player.y, BUILDINGS);
      setNearbyBuilding(nearbyBuilding);

      if (nearbyBuilding && input.wasInteractPressed()) {
        input.consumeInteract();
        navigateRef.current(nearbyBuilding.route);
      }

      const view = viewSizeRef.current;
      updateCamera(
        cameraRef.current,
        player.x,
        player.y,
        view.width,
        view.height,
        GAME_CONFIG.tileSize,
        GAME_CONFIG.mapWidth,
        GAME_CONFIG.mapHeight,
        reducedMotionRef.current ? 1 : 0.15
      );

      draw();
      frameId = requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (!running || frameId !== 0 || document.hidden) return;
      lastTime = performance.now();
      frameId = requestAnimationFrame(loop);
    };

    const onVisibilityChange = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    startLoop();

    return () => {
      running = false;
      stopLoop();
      observer?.disconnect();
      mediaQuery.removeEventListener('change', onReducedMotionChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', resize);
      window.removeEventListener('resize', updateMobile);
      input.detach();
      inputRef.current = null;
    };
  }, [setMenuOpen]);

  return {
    canvasRef,
    currentBuilding,
    isMobile,
    menuOpen: menuOpenState,
    setMenuOpen,
    setDirection,
    setInteractPressed,
    handleCanvasClick,
  };
}
