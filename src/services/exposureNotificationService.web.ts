import type { ExposureAlert } from '@/types/ExposureAlert';

// Web version: no notification. The PWA only measures while it's open, and then the card on the
// Meter tab already shows the alert (exposure-notifications OQ-005).
export async function showExposureNotification(_alert: ExposureAlert): Promise<void> {}
