import { describe, expect, it } from '@jest/globals';
import { DEFAULT_WARNING_SETTINGS, getNotificationStyle, readWarningSettings } from '@/utils/warningSettings';

describe('DEFAULT_WARNING_SETTINGS (BR-SET-003)', () => {
  it('has notifications and vibration on', () => {
    expect(DEFAULT_WARNING_SETTINGS).toEqual({ notifications: true, vibration: true });
  });
});

describe('readWarningSettings (AF-SET-006)', () => {
  it('keeps valid saved settings', () => {
    expect(readWarningSettings({ notifications: false, vibration: false })).toEqual({
      notifications: false,
      vibration: false,
    });
  });

  it.each([undefined, null, 'on', 42, []])('gives the defaults for %j', (saved) => {
    expect(readWarningSettings(saved)).toEqual(DEFAULT_WARNING_SETTINGS);
  });

  it('fills a missing or damaged field with its default and keeps the other', () => {
    expect(readWarningSettings({ notifications: false })).toEqual({ notifications: false, vibration: true });
    expect(readWarningSettings({ notifications: 'no', vibration: false })).toEqual({
      notifications: true,
      vibration: false,
    });
  });
});

describe('getNotificationStyle (BR-SET-004)', () => {
  it.each([
    [{ notifications: true, vibration: true }, 'vibrate'],
    [{ notifications: true, vibration: false }, 'noVibration'],
    [{ notifications: false, vibration: true }, 'off'],
    [{ notifications: false, vibration: false }, 'off'],
  ])('%j gives %s', (settings, style) => {
    expect(getNotificationStyle(settings)).toBe(style);
  });
});
