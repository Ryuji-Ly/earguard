import { jest } from '@jest/globals';

// The phone's key-value storage has native code that doesn't exist in Jest. The package ships an
// in-memory stand-in for tests, which behaves like the real storage (settings-profile).
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
