/// <reference types="vitest/config" />
import { execSync } from 'node:child_process';
import { globSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath, URL } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { BaseSequencer, type TestSpecification } from 'vitest/node';

/** The commit this build was made from, or 'dev' where git can't say (a copied folder). */
function buildCommit(): string {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return 'dev';
  }
}

/** Every test file the suite runs. */
const TEST_FILES = ['src/**/*.test.{ts,tsx}', 'electron/**/*.test.ts'];

/** Where the suite is, whatever directory it was started from. */
const ROOT = fileURLToPath(new URL('.', import.meta.url));

/**
 * What in a test file reaches past it: a module mock or reset, a stubbed global, a spy, a clock
 * held, a browser-like page.
 */
const LEAKS =
  /\bvi\.(mock|doMock|resetModules|stubGlobal|stubEnv|spyOn|useFakeTimers|setSystemTime)\(|@vitest-environment/;

/**
 * The test files that must each start from fresh modules: the screens and the device adapters
 * (a page, storage and shells), and any file whose source reaches past itself (`LEAKS`), read
 * from the files so a new mock is kept apart without anyone listing it. Every other file shares
 * its worker's modules: re-importing the game for each of ~500 files was most of the suite's time.
 */
function isolatedTests(): string[] {
  const kept = ['src/ui/**/*.test.{ts,tsx}', 'src/platform/**/*.test.ts', 'electron/**/*.test.ts'];
  const leaking = globSync(TEST_FILES, { cwd: ROOT })
    .filter((f) => LEAKS.test(readFileSync(join(ROOT, f), 'utf8')))
    // A glob takes forward slashes, and Windows gives back its own.
    .map((f) => f.replaceAll('\\', '/'));
  return [...kept, ...leaking];
}

// Only a test run needs it: `vite dev` and the builds load this config too.
const ISOLATED_TESTS = process.env.VITEST ? isolatedTests() : [];

/** Where the long test files live: fights by the thousand, a career lived day by day. */
const LONG_RUNNING = /[\\/]src[\\/]test[\\/](bench|pacing)[\\/]/;

/**
 * Starts the long files first, so the short ones fill the cores around them; a file that failed
 * last time still goes before them all, as vitest has it. Vitest orders by the last run's times
 * when it has them (CI keeps them, `ci.yml`) and by file size when it hasn't (a new file, a cold
 * cache), and a bench file is a few lines calling its helpers: by size it started last and ran
 * alone at the end.
 */
class LongFilesFirst extends BaseSequencer {
  override async sort(files: TestSpecification[]): Promise<TestSpecification[]> {
    const rank = (f: TestSpecification) => {
      if (this.failedLastTime(f)) return 0;
      return LONG_RUNNING.test(f.moduleId) ? 1 : 2;
    };
    // A stable sort: within a rank, vitest's own order.
    return (await super.sort(files)).sort((a, b) => rank(a) - rank(b));
  }

  private failedLastTime(f: TestSpecification): boolean {
    const key = `${f.project.name}:${relative(f.project.config.root, f.moduleId)}`;
    return this.ctx.cache.getFileTestResults(key)?.failed === true;
  }
}

export default defineConfig({
  // Which build this is, shown on the title screen and in Settings (`game/buildStamp.ts`).
  define: {
    __BUILD_COMMIT__: JSON.stringify(buildCommit()),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)),
  },
  // Relative base so the build works from any static host sub-path (e.g. GitHub Pages).
  base: './',
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      // Fonts are precached too, or the game falls back to system fonts offline. The game is one
      // bundle of code and content (both packs in a personal build), past workbox's 2 MiB default;
      // anything not precached is missing offline, so the limit sits well above it.
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
      manifest: {
        name: 'Shinobi RPG — Lantern Village',
        short_name: 'Shinobi RPG',
        description: 'A text-based shinobi life RPG you can play offline.',
        theme_color: '#14121a',
        background_color: '#14121a',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['src/test/setup.ts'],
    // Whole fights and UI rounds take seconds each, and a busy CI runner can double that: the
    // default 5s failed tests that run in under 3s locally.
    testTimeout: 20_000,
    // The benches are fights from start to finish, all CPU: a core left idle by the default
    // (one less than there are) is a quarter of a CI runner's four.
    maxWorkers: '100%',
    sequence: { sequencer: LongFilesFirst },
    projects: [
      { extends: true, test: { name: 'isolated', include: ISOLATED_TESTS } },
      {
        extends: true,
        test: { name: 'shared', include: TEST_FILES, exclude: ISOLATED_TESTS, isolate: false },
      },
    ],
  },
});
