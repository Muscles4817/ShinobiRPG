---
paths:
  - "src/game/persistence/**"
  - "src/platform/**"
  - "electron/**"
  - "src/ui/saveKeeping.ts"
  - "src/ui/useGameSession*"
  - "src/main.tsx"
  - "scripts/**"
  - "capacitor.config.ts"
  - "electron-builder.json"
  - ".github/workflows/**"
  - "docs/desktop.md"
  - "docs/mobile.md"
  - "docs/app-builds.md"
---

# Saves, storage and the native shells

## Recipes

- **Run in a native shell (the desktop or phone app):** implement a `StorageBackend`
  (`platform/storageBackend.ts`: read, write and remove the `save`, `prefs`, `edits` and `rescue`
  slots, writes atomic) and add a `NativeBackend` that detects the shell to `NATIVE_BACKENDS` in
  `platform/chooseStores.ts`. `openCachedStores` reads everything at boot and writes behind each
  save, so the game stays synchronous; a failed write is reported by the next save, and the
  service worker is registered only outside a shell. In the desktop app a window close is held
  until the writes under way are done (`platform/keepWrites.ts`, at most `HOLD_LIMIT_MS`), and a
  quit asked during it goes ahead once the window closes (`electron/main.ts`). The phone app's is
  `platform/capacitorBackend.ts` (files in the app's data directory) with `phoneShell.ts`
  (status bar, Android back as Esc); `docs/mobile.md` says how to build it.
  The **App builds** workflow (`.github/workflows/app-builds.yml`) builds the Windows installer
  and the Android APK on every push to main and keeps them as run artifacts, never a public
  release (the repository is public); Android is release-signed from the repository's secrets
  when they are set (`docs/app-builds.md`). `build:release` is a node script
  (`scripts/build-release.mjs`), so every release command runs from any shell.
- **Change the save shape:** bump `SAVE_VERSION`, add a migration in `game/persistence/migrations.ts`,
  and a test that a previous-version save still loads. Never break existing saves.
- **A save is never lost quietly** (`ui/saveKeeping.ts`): loading never throws (`readSave`; a
  migration that chokes is an error, not a crash), and the `rescue` store keeps one copy of the
  last save that couldn't be read, was written by an older version (as it was before migrating)
  or was replaced by a new game or a loaded save. Settings, Save data copies the save out as
  text, loads one pasted in and brings the kept copy back (from the title only). A screen that
  throws while drawing shows the crash screen (`components/CrashScreen.tsx`), never a blank
  window; anything that replaces the save must go through `replace` in `useGameSession`.
