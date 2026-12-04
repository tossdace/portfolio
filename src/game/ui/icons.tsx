import { BookOpen, ChessKnight, Clock, FlaskConical, Landmark, Mail } from 'lucide-react';
import type { BuildingIcon } from '@/game/config';

const ICONS = {
  museum: Landmark,
  lab: FlaskConical,
  library: BookOpen,
  hall: Clock,
  mail: Mail,
  chess: ChessKnight,
} as const;

export function BuildingGlyph({ icon, size = 20 }: { icon: BuildingIcon; size?: number }) {
  const Icon = ICONS[icon];
  return <Icon size={size} strokeWidth={2.2} aria-hidden="true" />;
}
