import { z } from 'zod';

export const quitSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter a habit name.')
    .max(60, 'Habit name must be 60 characters or less.'),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date.'),
});
