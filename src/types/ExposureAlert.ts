// The warnings EarGuard gives while measuring (exposure-notifications).
// - earplugs: it stays very loud, put your earplugs in
// - break: the safe dose of this measurement is used up, take a break
export type ExposureAlert = 'earplugs' | 'break';

export interface ExposureAlertContent {
  title: string;
  message: string;
}
