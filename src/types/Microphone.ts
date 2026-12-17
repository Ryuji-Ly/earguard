// Why listening could not start. The UI shows a different message (and fallback) for each.
// - unsupported: this platform/browser has no usable microphone API (or the page isn't HTTPS)
// - denied: the user (or browser settings) refused microphone permission
// - blocked: refused on Android and the app may not ask again; only the phone's settings can
//   turn it back on (native-microphone Story_002). Never returned on the web.
// - unavailable: permission was fine, but no working microphone was found or it's in use
export type MicrophoneError = 'unsupported' | 'denied' | 'blocked' | 'unavailable';

// A running measurement. Call stop() to release the microphone.
export interface MicrophoneSession {
  stop: () => void;
}

// Either it started, or it tells you why not. The caller must check `ok` before using `session`.
export type StartListeningResult =
  | { ok: true; session: MicrophoneSession }
  | { ok: false; error: MicrophoneError };

// Where the live meter is: not started, waiting for the permission prompt, measuring, or failed.
export type MicrophoneStatus = 'idle' | 'requesting' | 'listening' | MicrophoneError;
