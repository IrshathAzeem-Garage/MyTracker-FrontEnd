import { describe, expect, it } from 'vitest';
import { displayNameSchema } from './schema';

describe('displayNameSchema', () => {
  it('trims and accepts 1 to 40 characters', () => {
    const result = displayNameSchema.safeParse({ display_name: '  Irshad  ' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.display_name).toBe('Irshad');
    }
  });

  it('rejects empty or whitespace-only display name', () => {
    expect(displayNameSchema.safeParse({ display_name: '' }).success).toBe(false);
    expect(displayNameSchema.safeParse({ display_name: '   ' }).success).toBe(false);
  });

  it('rejects display name over 40 characters', () => {
    const result = displayNameSchema.safeParse({ display_name: 'a'.repeat(41) });
    expect(result.success).toBe(false);
  });
});
