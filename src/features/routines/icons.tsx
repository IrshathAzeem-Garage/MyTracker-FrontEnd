import {
  BookOpen,
  Check,
  Droplet,
  Dumbbell,
  Moon,
  Sun,
  Utensils,
  type LucideIcon,
} from 'lucide-react';
import type { RoutineIcon, TimeOfDay } from '../../domain/streak';

export interface RoutineIconMeta {
  id: RoutineIcon;
  label: string;
  hue: string;
  tint: string;
  Icon: LucideIcon;
}

export const ROUTINE_ICONS: RoutineIconMeta[] = [
  { id: 'sun', label: 'Morning', hue: '#E39A2B', tint: '#E39A2B22', Icon: Sun },
  { id: 'bowl', label: 'Food', hue: '#D9714E', tint: '#D9714E22', Icon: Utensils },
  { id: 'water', label: 'Water', hue: '#2F8FB8', tint: '#2F8FB822', Icon: Droplet },
  { id: 'book', label: 'Study', hue: '#6C6BC4', tint: '#6C6BC422', Icon: BookOpen },
  { id: 'dumbbell', label: 'Exercise', hue: '#C65B55', tint: '#C65B5522', Icon: Dumbbell },
  { id: 'moon', label: 'Night', hue: '#4C63A8', tint: '#4C63A822', Icon: Moon },
  { id: 'check', label: 'General', hue: '#2A8F70', tint: '#2A8F7022', Icon: Check },
];

export function getRoutineIconMeta(icon: RoutineIcon): RoutineIconMeta {
  return ROUTINE_ICONS.find((m) => m.id === icon) ?? ROUTINE_ICONS[6]!;
}

export const TIME_OF_DAY_OPTIONS: { id: TimeOfDay; label: string }[] = [
  { id: 'morning', label: 'Morning' },
  { id: 'day', label: 'Day' },
  { id: 'night', label: 'Night' },
  { id: 'anytime', label: 'Anytime' },
];

export const WEEKDAY_OPTIONS: { id: number; short: string; label: string }[] = [
  { id: 1, short: 'M', label: 'Monday' },
  { id: 2, short: 'T', label: 'Tuesday' },
  { id: 3, short: 'W', label: 'Wednesday' },
  { id: 4, short: 'T', label: 'Thursday' },
  { id: 5, short: 'F', label: 'Friday' },
  { id: 6, short: 'S', label: 'Saturday' },
  { id: 7, short: 'S', label: 'Sunday' },
];
