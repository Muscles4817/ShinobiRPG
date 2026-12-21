import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';

import { CAPACITOR_SHELL } from '@/platform/capacitorBackend';
import { chooseStores } from '@/platform/chooseStores';
import { ELECTRON_SHELL } from '@/platform/electronBackend';
import { holdCloseForWrites } from '@/platform/keepWrites';
import { startPhoneShell } from '@/platform/phoneShell';
import { App } from '@/ui/App';
import '@/ui/theme/fonts.css';
import '@/ui/theme/tokens.css';
import '@/ui/theme/base.css';
import '@/ui/styles/shell.css';
import '@/ui/styles/hub.css';
import '@/ui/styles/scenery.css';
import '@/ui/styles/places.css';
import '@/ui/styles/compounds.css';
import '@/ui/styles/companions.css';
import '@/ui/styles/leisure.css';
import '@/ui/styles/board.css';
import '@/ui/styles/you.css';
import '@/ui/styles/scenes.css';
import '@/ui/styles/story.css';
import '@/ui/styles/arcs.css';
import '@/ui/styles/encounter.css';
import '@/ui/styles/exam.css';
import '@/ui/styles/creation.css';
import '@/ui/styles/wide-creation.css';
import '@/ui/styles/people.css';
import '@/ui/styles/profile.css';
import '@/ui/styles/teachers.css';
import '@/ui/styles/sensei.css';
import '@/ui/styles/library.css';
import '@/ui/styles/plan.css';
import '@/ui/styles/watch.css';
import '@/ui/styles/fight.css';
import '@/ui/styles/glossary.css';
import '@/ui/styles/cues.css';
import '@/ui/styles/cues-village.css';
import '@/ui/styles/motion.css';
import '@/ui/styles/menu.css';
import '@/ui/styles/title-sky.css';
import '@/ui/styles/versus.css';
import '@/ui/styles/editor.css';
import '@/ui/styles/forge.css';
import '@/ui/styles/finder.css';
import '@/ui/styles/settings.css';
import '@/ui/styles/dayend.css';
import '@/ui/styles/honours.css';
import './ui/styles/rival.css';
import '@/ui/styles/notes.css';
import '@/ui/styles/home.css';
import '@/ui/styles/fieldbook.css';
import '@/ui/styles/journey.css';
import '@/ui/styles/wide.css';
import '@/ui/styles/wide-places.css';
import '@/ui/styles/wide-tabs.css';
import '@/ui/styles/wide-scenes.css';
import '@/ui/styles/wide-menu.css';

// Composition root for the app: choose the platform adapters here.
const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

async function boot(container: HTMLElement): Promise<void> {
  const { stores, shell, writes } = await chooseStores();
  // The desktop app's saves are written behind the game: a close waits for the last one.
  if (writes && shell === ELECTRON_SHELL) holdCloseForWrites(writes, window);
  createRoot(container).render(
    <StrictMode>
      <App store={stores.save} prefs={stores.prefs} edits={stores.edits} rescue={stores.rescue} />
    </StrictMode>,
  );
  // An app ships its files with it; only the web build caches itself for offline play.
  if (!shell) registerSW({ immediate: true });
  if (shell === CAPACITOR_SHELL) void startPhoneShell();
}

// If the device's files can't be opened at all, say so; a blank window says nothing.
boot(root).catch((error: unknown) => {
  root.textContent = `The game couldn’t start: ${error instanceof Error ? error.message : String(error)}`;
});
