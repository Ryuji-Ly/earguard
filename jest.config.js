// Jest tests the pure rules and the Android code (ADR005). Cypress tests the web build.
module.exports = {
  // Resolves files like an Android build: microphoneService.ts, not microphoneService.web.ts.
  preset: 'jest-expo/android',
  testMatch: ['<rootDir>/tests/**/*.test.ts'],
  setupFiles: ['<rootDir>/tests/setup.ts'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  clearMocks: true,
};
