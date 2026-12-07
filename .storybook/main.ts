import type { StorybookConfig } from '@storybook/react-vite';
import { mergeConfig } from 'vite';
import { transformAsync } from '@babel/core';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const REACT_NATIVE_PACKAGE_REGEX = /node_modules\/(react-native|@react-native|@expo|expo(-[a-z-]+)?)\/.*\.js$/;

const babelTransformReactNative = async (code: string, filename: string): Promise<string> => {
  const result = await transformAsync(code, {
    filename,
    babelrc: false,
    configFile: false,
    sourceType: 'unambiguous',
    presets: [
      '@babel/preset-flow',
      ['@babel/preset-react', { runtime: 'automatic' }],
    ],
  });
  return result?.code ?? code;
};

const reactNativeVitePlugin = {
  name: 'react-native-node-modules',
  enforce: 'pre' as const,
  async transform(code: string, id: string) {
    if (!REACT_NATIVE_PACKAGE_REGEX.test(id)) return null;
    const transformed = await babelTransformReactNative(code, id);
    return { code: transformed };
  },
};

const reactNativeEsbuildPlugin = {
  name: 'react-native-flow-strip',
  setup(build: any) {
    build.onLoad({ filter: REACT_NATIVE_PACKAGE_REGEX }, async (args: any) => {
      const code = readFileSync(args.path, 'utf8');
      const transformed = await babelTransformReactNative(code, args.path);
      return { contents: transformed, loader: 'js' };
    });
  },
};

const config: StorybookConfig = {
  stories: ['../src/components/primitives/**/*.stories.tsx'],
  addons: [],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  viteFinal: async (baseConfig, { configType }) => {
    return mergeConfig(baseConfig, {
      // React Native code expects the global __DEV__ flag (Metro sets it). Since the Expo SDK
      // upgrade (Story_001), @expo/vector-icons reads it, so Storybook has to define it too.
      define: {
        __DEV__: JSON.stringify(configType === 'DEVELOPMENT'),
      },
      resolve: {
        // Prefer the `.web` variant of a file, like Metro does for the web build. Since the Expo SDK
        // upgrade (Story_001), expo-modules-core needs this to pick its browser implementation.
        extensions: ['.web.tsx', '.web.ts', '.web.jsx', '.web.js', '.tsx', '.ts', '.jsx', '.js', '.mjs', '.json'],
        alias: {
          'react-native': 'react-native-web',
          'node:async_hooks': resolve(process.cwd(), '.storybook/stubs/asyncHooks.ts'),
          // Same alias as tsconfig "paths", so components can import from '@/...'.
          '@': resolve(process.cwd(), 'src'),
        },
      },
      plugins: [reactNativeVitePlugin],
      esbuild: {
        jsx: 'automatic',
        jsxImportSource: 'react',
      },
      optimizeDeps: {
        esbuildOptions: {
          plugins: [reactNativeEsbuildPlugin],
          jsx: 'automatic',
          jsxImportSource: 'react',
        },
      },
    });
  },
};

export default config;
