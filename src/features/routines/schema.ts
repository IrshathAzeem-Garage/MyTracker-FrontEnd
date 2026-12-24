import { z } from 'zod';

export const routineSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter a routine name.')
    .max(60, 'Routine name must be 60 characters or less.'),
  weekdays: z
    .array(z.number().int().min(1).max(7))
    .min(1, 'Pick at least one day.')
    .max(7),
  icon: z.enum(['sun', 'bowl', 'water', 'book', 'dumbbell', 'moon', 'check']),
  time_of_day: z.enum(['morning', 'day', 'night', 'anytime']),
});

export const reasonSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, 'Enter a reason.')
    .max(40, 'Reason must be 40 characters or less.'),
});

export type RoutineFormValues = z.infer<typeof routineSchema>;
