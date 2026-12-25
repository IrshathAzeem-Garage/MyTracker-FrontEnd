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
  bgVar: string;
  borderVar: string;
  Icon: LucideIcon;
}

export const ROUTINE_ICONS: RoutineIconMeta[] = [
  { id: 'sun', label: 'Morning', bgVar: 'var(--color-tint-1-bg)', borderVar: 'var(--color-tint-1-border)', Icon: Sun },
  { id: 'water', label: 'Water', bgVar: 'var(--color-tint-2-bg)', borderVar: 'var(--color-tint-2-border)', Icon: Droplet },
  { id: 'bowl', label: 'Food', bgVar: 'var(--color-tint-3-bg)', borderVar: 'var(--color-tint-3-border)', Icon: Utensils },
  { id: 'dumbbell', label: 'Exercise', bgVar: 'var(--color-tint-4-bg)', borderVar: 'var(--color-tint-4-border)', Icon: Dumbbell },
  { id: 'book', label: 'Study', bgVar: 'var(--color-tint-5-bg)', borderVar: 'var(--color-tint-5-border)', Icon: BookOpen },
  { id: 'moon', label: 'Night', bgVar: 'var(--color-tint-6-bg)', borderVar: 'var(--color-tint-6-border)', Icon: Moon },
  { id: 'check', label: 'General', bgVar: 'var(--color-tint-2-bg)', borderVar: 'var(--color-tint-2-border)', Icon: Check },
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
