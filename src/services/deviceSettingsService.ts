import { Linking } from 'react-native';

/**
 * Opens EarGuard's page in the phone's settings app, where the user can turn the
 * microphone permission back on after refusing it permanently (native-microphone Story_002, AF-MIC-002).
 * Only offered on Android: the web never reports the 'blocked' microphone error.
 */
export async function openAppSettings(): Promise<void> {
  await Linking.openSettings();
}
