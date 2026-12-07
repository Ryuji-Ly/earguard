// Storybook only (Story_001). expo-font's web build imports Node's `node:async_hooks` for
// server-side rendering, but only uses it when there is no `window`. Storybook always runs in the
// browser, so this placeholder is never called; it only lets Vite bundle the import.
export class AsyncLocalStorage<T> {
  getStore(): T | undefined {
    return undefined;
  }

  run<R>(_store: T, callback: () => R): R {
    return callback();
  }
}
