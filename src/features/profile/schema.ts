import { z } from 'zod';

export const displayNameSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(1, 'Enter a display name.')
    .max(40, 'Display name must be 40 characters or less.'),
});

export type DisplayNameValues = z.infer<typeof displayNameSchema>;
