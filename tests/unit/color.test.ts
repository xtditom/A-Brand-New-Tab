import { describe, expect, it } from 'vitest';
import { accentForeground } from '../../src/services/color';
describe('custom accent text contrast', () => {
  it('uses light text on dark accents and dark text on light accents', () => {
    expect(accentForeground('#000000')).toBe('#ffffff');
    expect(accentForeground('#ffffff')).toBe('#000000');
    expect(accentForeground('#c5d7b5')).toBe('#000000');
    expect(accentForeground('#113355')).toBe('#ffffff');
  });
});
