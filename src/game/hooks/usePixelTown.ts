'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlayerState, CameraState, Building, Direction, NPC } from '@/game/types';
import { GAME_CONFIG, BUILDINGS, NPCS } from '@/game/types';
import { TOWN_MAP } from '@/game/map/townMap';
import { createInputSystem, tryMove, updateCamera, getDirectionFromMovement, checkBuildingInteraction } from '@/game/input/input';
import { renderMap, renderBuildings, renderPlayer, renderNPCs, renderInteractionPrompt } from '@/game/rendering/renderer';

export interface UsePixelTownReturn {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  currentBuilding: Building | null;
  showInteractionPrompt: boolean;
  promptBuilding: Building | null;
  isMobile: boolean;
  touchJoystick: { x: number; y: number; active: boolean };
  touchInteract: boolean;
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
  navigateToBuilding: (route: string) => void;
}

export function usePixelTown(onNavigate: (route: string) => void): UsePixelTownReturn {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const inputRef = useRef<ReturnType<typeof createInputSystem> | null>(null);
  const reducedMotionRef = useRef(false);

  const [player, setPlayer] = useState<PlayerState>({
    x: 32,
    y: 40,
    direction: 'down',
    isMoving: false,
    animationFrame: 0,
    animationTimer: 0,
  });

  const [camera, setCamera] = useState<CameraState>({
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
  });

  const [currentBuilding, setCurrentBuilding] = useState<Building | null>(null);
  const [showInteractionPrompt, setShowInteractionPrompt] = useState(false);
  const [promptBuilding, setPromptBuilding] = useState<Building | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [touchJoystick, setTouchJoystick] = useState({ x: 0, y: 0, active: false });
  const [touchInteract, setTouchInteract] = useState(false);

  // Initialize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Check reduced motion preference
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mediaQuery.matches;
    const handleChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mediaQuery.addEventListener('change', handleChange);

    // Setup canvas
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = GAME_CONFIG.canvasWidth * dpr;
    canvas.height = GAME_CONFIG.canvasHeight * dpr;
    canvas.style.width = `${GAME_CONFIG.canvasWidth}px`;
    canvas.style.height = `${GAME_CONFIG.canvasHeight}px`;

    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    // Initialize input system
    inputRef.current = createInputSystem();
    inputRef.current.attach(canvas);

    // Mobile detection
    const checkMobile = () => {
      const mobile = window.innerWidth <= 768 || 'ontouchstart' in window;
      setIsMobile(mobile);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);

    // Initial camera position
    setCamera({
      x: player.x * GAME_CONFIG.tileSize - GAME_CONFIG.canvasWidth / 2,
      y: player.y * GAME_CONFIG.tileSize - GAME_CONFIG.canvasHeight / 2,
      targetX: player.x * GAME_CONFIG.tileSize - GAME_CONFIG.canvasWidth / 2,
      targetY: player.y * GAME_CONFIG.tileSize - GAME_CONFIG.canvasHeight / 2,
    });

    lastTimeRef.current = performance.now();

    // Game loop
    function gameLoop(time: number) {
      const deltaTime = time - lastTimeRef.current;
      lastTimeRef.current = time;

      const input = inputRef.current;
      if (!input) return;

      // Handle menu toggle
      if (input.wasMenuPressed()) {
        input.consumeMenu();
        setMenuOpen(prev => !prev);
      }

      // Don't process movement if menu is open or input is disabled
      if (!menuOpen && input.enabled) {
        // Get movement vector
        const movement = input.getMovementVector();

        if (movement.x !== 0 || movement.y !== 0) {
          // Move player
          const newPos = tryMove(
            player.x,
            player.y,
            movement.x,
            movement.y,
            GAME_CONFIG.playerSpeed * (deltaTime / 16.67), // Normalize to 60fps
            undefined,
            0.6,
            0.75
          );

          const newDirection = getDirectionFromMovement(movement.x, movement.y, player.direction);

          setPlayer(prev => ({
            ...prev,
            x: newPos.x,
            y: newPos.y,
            direction: newDirection,
            isMoving: true,
            animationTimer: prev.animationTimer + deltaTime,
            animationFrame: Math.floor((prev.animationTimer + deltaTime) / GAME_CONFIG.animationFrameRate) % 3,
          }));
        } else {
          // Idle
          setPlayer(prev => ({
            ...prev,
            isMoving: false,
            animationFrame: 0,
            animationTimer: 0,
          }));
        }

        // Update camera
        setCamera(prev => {
          const newCamera = { ...prev };
          updateCamera(
            newCamera,
            player.x,
            player.y,
            GAME_CONFIG.canvasWidth,
            GAME_CONFIG.canvasHeight,
            GAME_CONFIG.tileSize,
            GAME_CONFIG.mapWidth,
            GAME_CONFIG.mapHeight
          );
          return newCamera;
        });

        // Check building interaction
        const nearbyBuilding = checkBuildingInteraction(player.x, player.y, BUILDINGS);
        if (nearbyBuilding) {
          setCurrentBuilding(nearbyBuilding);
          setPromptBuilding(nearbyBuilding);
          setShowInteractionPrompt(true);

          // Handle interaction
          if (input.wasInteractPressed() || touchInteract) {
            input.consumeInteract();
            setTouchInteract(false);
            onNavigate(nearbyBuilding.route);
          }
        } else {
          setCurrentBuilding(null);
          setPromptBuilding(null);
          setShowInteractionPrompt(false);
        }
      }

      // Update touch joystick state from input
      if (input.touchState.active) {
        setTouchJoystick({
          x: input.touchState.joystickX,
          y: input.touchState.joystickY,
          active: true,
        });
      } else {
        setTouchJoystick(prev => ({ ...prev, active: false }));
      }

      // Render
      const canvasEl = canvasRef.current;
      if (canvasEl) {
        const ctx = canvasEl.getContext('2d')!;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, GAME_CONFIG.canvasWidth, GAME_CONFIG.canvasHeight);

        // Render layers
        renderMap(ctx, TOWN_MAP, camera.x, camera.y, GAME_CONFIG.canvasWidth, GAME_CONFIG.canvasHeight, GAME_CONFIG.tileSize);
        renderBuildings(ctx, BUILDINGS, camera.x, camera.y, GAME_CONFIG.tileSize);
        renderNPCs(ctx, NPCS, camera.x, camera.y, GAME_CONFIG.tileSize);
        renderPlayer(ctx, player.x, player.y, player.direction, player.isMoving, player.animationFrame, camera.x, camera.y, GAME_CONFIG.tileSize);

        if (showInteractionPrompt && promptBuilding) {
          renderInteractionPrompt(ctx, {
            buildingId: promptBuilding.id,
            visible: true,
            x: promptBuilding.entrance.x,
            y: promptBuilding.entrance.y - 1.5,
          }, camera.x, camera.y, GAME_CONFIG.tileSize);
        }
      }

      animationFrameRef.current = requestAnimationFrame(gameLoop);
    }

    animationFrameRef.current = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animationFrameRef.current);
      mediaQuery.removeEventListener('change', handleChange);
      window.removeEventListener('resize', checkMobile);
      inputRef.current?.detach();
    };
  }, [player.x, player.y, menuOpen, touchInteract, onNavigate]);

  // Handle touch interact button
  const handleTouchInteract = useCallback(() => {
    setTouchInteract(true);
    // Reset after a short delay
    setTimeout(() => setTouchInteract(false), 100);
  }, []);

  const navigateToBuilding = useCallback((route: string) => {
    onNavigate(route);
  }, [onNavigate]);

  return {
    canvasRef,
    currentBuilding,
    showInteractionPrompt,
    promptBuilding,
    isMobile,
    touchJoystick,
    touchInteract,
    menuOpen,
    setMenuOpen,
    navigateToBuilding,
  };
}