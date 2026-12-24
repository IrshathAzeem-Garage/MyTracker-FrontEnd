import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email.').max(254, 'Email is too long.'),
  password: z
    .string()
    .min(8, 'Password needs at least 8 characters.')
    .max(72, 'Password must be 72 characters or less.'),
});

export type LoginValues = z.infer<typeof loginSchema>;
