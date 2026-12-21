import { describe, expect, it } from '@jest/globals';
import { checkDisplayName } from '@/utils/displayName';

describe('checkDisplayName (BR-SET-001)', () => {
  it('accepts a normal name', () => {
    expect(checkDisplayName('Alex')).toEqual({ ok: true, name: 'Alex' });
  });

  it('removes spaces at the start and end', () => {
    expect(checkDisplayName('  Alex Kim  ')).toEqual({ ok: true, name: 'Alex Kim' });
  });

  it.each(['', '   '])('refuses an empty name (%j)', (text) => {
    expect(checkDisplayName(text)).toEqual({ ok: false, error: 'Enter a name.' });
  });

  it.each([1, 40])('accepts %i characters', (length) => {
    expect(checkDisplayName('a'.repeat(length)).ok).toBe(true);
  });

  it('refuses 41 characters', () => {
    expect(checkDisplayName('a'.repeat(41))).toEqual({ ok: false, error: 'Use at most 40 characters.' });
  });

  it('counts the length after trimming', () => {
    expect(checkDisplayName(` ${'a'.repeat(40)} `)).toEqual({ ok: true, name: 'a'.repeat(40) });
  });
});
