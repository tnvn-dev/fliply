import { useRef, useState } from 'react';
import type { Library } from '../shared/model';
import type { LibraryStore } from '../features/decks/storage';

export function useLibrary(initial: Library, store: LibraryStore, hasLoadError: boolean) {
  const [library, setLibrary] = useState(initial);
  const [hasWriteError, setWriteError] = useState(false);
  const [isSaving, setSaving] = useState(false);
  const latest = useRef(initial);

  // Compose rapid actions against the queued state, not the last render. Only
  // display the new snapshot after commit, or with a warning in memory-only mode.
  async function update(change: (previous: Library) => Library) {
    const next = change(latest.current);
    if (next === latest.current) return;
    latest.current = next;
    if (!hasLoadError) {
      setSaving(true);
      try {
        await store.save(next);
        setWriteError(false);
      } catch {
        setWriteError(true);
      } finally {
        if (latest.current === next) setSaving(false);
      }
    }
    setLibrary(next);
  }

  return { library, update, isSaving, hasWriteError };
}
