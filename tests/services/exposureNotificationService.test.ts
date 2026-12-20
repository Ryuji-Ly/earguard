import { beforeAll, beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { ExposureAlert } from '@/types/ExposureAlert';

// expo-notifications itself is real here; only its native (Kotlin) modules are replaced.
// So these tests check what Android receives, after the library's own validation.
const mockSetChannel = jest.fn<(id: string, channel: object) => Promise<object>>();
const mockSchedule = jest.fn<(id: string, content: object, trigger: object) => Promise<string>>();

let showExposureNotification: (alert: ExposureAlert) => Promise<void>;

beforeAll(() => {
  const unusedModules = [
    'ExpoBackgroundNotificationTasksModule',
    'ExpoBadgeModule',
    'ExpoNotificationCategoriesModule',
    'ExpoNotificationChannelGroupManager',
    'ExpoNotificationPermissionsModule',
    'ExpoNotificationPresenter',
    'ExpoNotificationsEmitter',
    'ExpoNotificationsHandlerModule',
    'ExpoPushTokenManager',
    'NotificationsServerRegistrationModule',
  ];
  Object.assign(globalThis.expo.modules, Object.fromEntries(unusedModules.map((name) => [name, {}])), {
    ExpoNotificationChannelManager: {
      setNotificationChannelAsync: (id: string, channel: object) => mockSetChannel(id, channel),
    },
    ExpoNotificationScheduler: {
      scheduleNotificationAsync: (id: string, content: object, trigger: object) => mockSchedule(id, content, trigger),
    },
  });
  // Imported here, because the library looks up its native modules when it's loaded.
  ({ showExposureNotification } = jest.requireActual<typeof import('@/services/exposureNotificationService')>(
    '@/services/exposureNotificationService',
  ));
});

describe('showExposureNotification', () => {
  beforeEach(() => {
    mockSetChannel.mockResolvedValue({});
    mockSchedule.mockResolvedValue('id');
  });

  it('hands Android the text and a channel without a time, so it shows right away', async () => {
    await showExposureNotification('earplugs');

    expect(mockSchedule).toHaveBeenCalledTimes(1);
    expect(mockSchedule).toHaveBeenCalledWith(
      'earplugs',
      expect.objectContaining({ title: 'Put your earplugs in', body: expect.stringContaining('very loud') }),
      { type: 'channel', channelId: 'hearing-warnings' },
    );
  });

  it('creates a channel with high importance and vibration before showing', async () => {
    await showExposureNotification('break');

    expect(mockSetChannel).toHaveBeenCalledWith(
      'hearing-warnings',
      // 6 is AndroidImportance.HIGH: pops up on screen.
      expect.objectContaining({ importance: 6, vibrationPattern: [0, 500, 250, 500] }),
    );
    expect(mockSetChannel.mock.invocationCallOrder[0]).toBeLessThan(mockSchedule.mock.invocationCallOrder[0] ?? 0);
  });

  it('does not throw when Android refuses the notification', async () => {
    mockSchedule.mockRejectedValue(new Error('refused'));

    await expect(showExposureNotification('break')).resolves.toBeUndefined();
  });

  it('does not throw when the channel cannot be created', async () => {
    mockSetChannel.mockRejectedValue(new Error('refused'));

    await expect(showExposureNotification('break')).resolves.toBeUndefined();
  });
});
