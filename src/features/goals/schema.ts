import { z } from 'zod';

export const goalSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter a goal name.')
    .max(80, 'Goal name must be 80 characters or less.'),
  target_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date.')
    .nullable(),
});

export const milestoneSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Enter a sub task.')
    .max(80, 'Sub task must be 80 characters or less.'),
});
