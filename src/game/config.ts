import { chess, profile, projects } from '@/data/portfolio';

/**
 * World coordinates are pixels of the town artwork (public/game/town.webp).
 * Authoring helpers below take coordinates measured on a 1456 px wide preview of
 * that artwork and convert them, which keeps the layout data easy to tune.
 */
export const WORLD = { width: 1672, height: 941 } as const;

const K = WORLD.width / 1456;
const px = (n: number) => Math.round(n * K);

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const rect = (x0: number, y0: number, x1: number, y1: number): Rect => ({
  x: px(x0),
  y: px(y0),
  w: px(x1 - x0),
  h: px(y1 - y0),
});

const pt = (x: number, y: number): Point => ({ x: px(x), y: px(y) });

export type Direction = 'up' | 'down' | 'left' | 'right';

export type BuildingIcon = 'museum' | 'lab' | 'library' | 'hall' | 'mail' | 'chess';

export interface BuildingDef {
  id: string;
  name: string;
  tagline: string;
  description: string;
  route: string;
  icon: BuildingIcon;
  /** Feet must be inside this rectangle for the enter prompt to appear. */
  trigger: Rect;
  /** Where the prompt bubble is anchored. */
  door: Point;
  /** Clickable area of the building on the map. */
  hit: Rect;
}

export const BUILDINGS: BuildingDef[] = [
  {
    id: 'museum',
    name: 'Museum',
    tagline: 'About Me',
    description: 'Introduction, interests and personal journey',
    route: '/museum',
    icon: 'museum',
    trigger: rect(495, 228, 600, 278),
    door: pt(548, 226),
    hit: rect(385, 0, 715, 255),
  },
  {
    id: 'laboratory',
    name: 'Laboratory',
    tagline: 'Projects',
    description: 'Projects, case studies and source code',
    route: '/laboratory',
    icon: 'lab',
    trigger: rect(1005, 215, 1135, 264),
    door: pt(1078, 222),
    hit: rect(940, 0, 1265, 252),
  },
  {
    id: 'library',
    name: 'Library',
    tagline: 'Skills & Learning',
    description: 'Skills, technologies and what I am learning',
    route: '/library',
    icon: 'library',
    trigger: rect(250, 440, 335, 492),
    door: pt(290, 448),
    hit: rect(180, 240, 445, 480),
  },
  {
    id: 'town-hall',
    name: 'Town Hall',
    tagline: 'Journey & Achievements',
    description: 'Education, timeline and achievements',
    route: '/town-hall',
    icon: 'hall',
    trigger: rect(1205, 438, 1315, 480),
    door: pt(1262, 442),
    hit: rect(1128, 205, 1398, 472),
  },
  {
    id: 'chess-pavilion',
    name: 'Chess Pavilion',
    tagline: 'Chess & Interests',
    description: 'Chess, gaming and other hobbies',
    route: '/arcade',
    icon: 'chess',
    trigger: rect(360, 622, 478, 674),
    door: pt(418, 638),
    hit: rect(322, 470, 520, 660),
  },
  {
    id: 'post-office',
    name: 'Post Office',
    tagline: 'Contact & Resume',
    description: 'Get in touch, links and resume',
    route: '/post-office',
    icon: 'mail',
    trigger: rect(1030, 625, 1122, 670),
    door: pt(1077, 632),
    hit: rect(958, 470, 1182, 662),
  },
];

export const SPAWN: Point = { x: 869, y: 656 };

/** Optional wandering behaviour; NPCs without it stay at their post. */
export interface WanderDef {
  /** How far (world px) the NPC may stray from its post. */
  radius: number;
  /** Walking speed in world px per second. */
  speed: number;
  /** Seconds the NPC stands still between walks: [min, max]. */
  pause: readonly [number, number];
}

export interface NpcDef {
  id: string;
  name: string;
  title: string;
  /** Short caption shown in the dialogue box. */
  area: string;
  x: number;
  y: number;
  route?: string;
  routeLabel?: string;
  lines: string[];
  wander?: WanderDef;
}

const learning = profile.currentLearning.join(' and ').toLowerCase();

const npc = (def: Omit<NpcDef, 'x' | 'y'> & { at: Point }): NpcDef => {
  const { at, ...rest } = def;
  return { ...rest, x: at.x, y: at.y };
};

export const NPCS: NpcDef[] = [
  npc({
    id: 'adol',
    name: 'Adol',
    title: 'Historian',
    area: 'Town history, artifacts and lore',
    at: pt(632, 296),
    route: '/museum',
    routeLabel: 'Visit the Museum',
    wander: { radius: 105, speed: 34, pause: [2.5, 6] },
    lines: [
      'Ah, a visitor! The Museum keeps the story of this town and the person who built it.',
      `${profile.name} is an ${profile.role.toLowerCase()} and the founder of ${profile.founderOf}.`,
      'Walk up the steps and step inside to read the rest.',
    ],
  }),
  npc({
    id: 'mirano',
    name: 'Prof. Mirano',
    title: 'Professor',
    area: 'Projects, research and innovation',
    at: pt(990, 276),
    route: '/laboratory',
    routeLabel: 'Visit the Laboratory',
    lines: [
      `The Laboratory holds ${projects.length} projects, each one with notes on how it was planned and built.`,
      `The one on the bench right now is ${profile.currentProject}.`,
      'Go on in. Case studies, demos and source links are all inside.',
    ],
  }),
  npc({
    id: 'yukino',
    name: 'Lady Yukino',
    title: 'Librarian',
    area: 'Learning, skills and resources',
    at: pt(362, 492),
    route: '/library',
    routeLabel: 'Visit the Library',
    wander: { radius: 90, speed: 28, pause: [3, 7] },
    lines: [
      "The library holds my tools, technologies and things I'm currently learning. Feel free to take a look!",
      `Right now the reading pile is about ${learning}.`,
    ],
  }),
  npc({
    id: 'george',
    name: 'Prof. George',
    title: 'Professor',
    area: 'Academics, guidance and mentorship',
    at: pt(224, 503),
    route: '/town-hall',
    routeLabel: 'Visit the Town Hall',
    wander: { radius: 80, speed: 30, pause: [2, 5] },
    lines: [
      'Studies come first around here, and then the experiments.',
      'If you want the academic side, Principal Toto keeps it all at the Town Hall.',
    ],
  }),
  npc({
    id: 'toto',
    name: 'Principal Toto',
    title: 'Principal',
    area: 'Education, achievements and opportunities',
    at: pt(1255, 492),
    route: '/town-hall',
    routeLabel: 'Visit the Town Hall',
    lines: [
      'Education, the timeline and achievements are all recorded at the Town Hall.',
      'Everything on those walls is genuine, so take your time reading it.',
    ],
  }),
  npc({
    id: 'ronzel',
    name: 'Ronzel',
    title: 'Postman',
    area: 'Messages, contact and resume',
    at: pt(1046, 672),
    route: '/post-office',
    routeLabel: 'Visit the Post Office',
    wander: { radius: 150, speed: 46, pause: [1.5, 4] },
    lines: [
      'Special delivery! Well, almost. I only carry what people send.',
      'Want to get in touch? Email, GitHub, LinkedIn and the resume are at the Post Office.',
    ],
  }),
  npc({
    id: 'warlord',
    name: 'Warlord',
    title: 'Warlord',
    area: 'Challenges, beyond work and hobbies',
    at: pt(446, 664),
    route: '/arcade',
    routeLabel: 'Visit the Chess Pavilion',
    wander: { radius: 120, speed: 38, pause: [2, 6] },
    lines: [
      `Chess is the town's favourite battlefield. ${profile.name} sits at ${chess.rating}.`,
      'Think you can hold your own? The board is waiting in the pavilion.',
    ],
  }),
  npc({
    id: 'sana',
    name: 'Sana',
    title: 'Spy',
    area: 'Intel, secrets and special missions',
    at: pt(822, 178),
    lines: [
      '...You found me. Not many people walk this far north.',
      `Quiet intel: ${profile.name} is currently building ${profile.currentProject}. You did not hear it from me.`,
    ],
  }),
];

export interface AnimalDef {
  kind: 'dog' | 'cat' | 'chicken';
  home: Point;
  radius: number;
  speed: number;
}

export const ANIMALS: AnimalDef[] = [
  { kind: 'dog', home: pt(720, 540), radius: 120, speed: 38 },
  { kind: 'cat', home: pt(780, 700), radius: 60, speed: 22 },
  { kind: 'chicken', home: pt(520, 484), radius: 70, speed: 20 },
];

export interface Canopy {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  /** The canopy covers the player while the player's feet are above this y. */
  base: number;
}

const canopy = (cx: number, cy: number, rx: number, ry: number, base: number): Canopy => ({
  cx: px(cx),
  cy: px(cy),
  rx: px(rx),
  ry: px(ry),
  base: px(base),
});

export const CANOPIES: Canopy[] = [
  canopy(570, 535, 50, 42, 590),
  canopy(935, 548, 30, 28, 585),
  canopy(980, 478, 36, 30, 520),
  canopy(806, 318, 50, 38, 362),
];

export const LAMPS: Point[] = [
  pt(645, 309),
  pt(885, 309),
  pt(645, 452),
  pt(880, 452),
  pt(887, 172),
  pt(693, 633),
  pt(823, 633),
  pt(693, 743),
  pt(823, 743),
  pt(871, 607),
];

export const SMOKE_EMITTERS: Point[] = [pt(998, 500), pt(368, 284)];

export const PETAL_ZONES: Rect[] = [
  rect(1340, 70, 1456, 260),
  rect(1340, 430, 1456, 600),
  rect(10, 700, 150, 800),
];

export const BUTTERFLY_ZONES: Rect[] = [
  rect(470, 560, 700, 640),
  rect(930, 540, 1180, 640),
  rect(600, 330, 940, 470),
];

/** Areas of the artwork that are open water, used for sparkle placement. */
export const WATER_ZONES: Rect[] = [
  rect(0, 190, 235, 819),
  rect(0, 690, 700, 819),
  rect(830, 695, 1456, 819),
];

export const BUILDING_ROUTES = BUILDINGS.map((b) => b.route);
