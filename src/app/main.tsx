import { createRoot } from 'react-dom/client';
import '@fontsource-variable/plus-jakarta-sans';
import './base.css';
import { initializeLanguage } from '../i18n';
import { LibraryStore } from '../features/decks/storage';
import { createLibrary } from '../shared/model';
import { App } from './App';

async function boot() {
  await initializeLanguage();
  const root = createRoot(document.getElementById('root')!);
  const store = new LibraryStore();
  // Keep studying possible even when the browser blocks or stalls IndexedDB.
  let hasTimedOut = false;
  const timeout = window.setTimeout(() => {
    hasTimedOut = true;
    root.render(<App store={new LibraryStore()} initialLibrary={createLibrary()} hasLoadError />);
  }, 4000);
  try {
    const library = await store.load();
    if (!hasTimedOut) root.render(<App store={store} initialLibrary={library} />);
  } catch {
    if (!hasTimedOut) root.render(<App store={store} initialLibrary={createLibrary()} hasLoadError />);
  } finally {
    window.clearTimeout(timeout);
  }
}

void boot();
