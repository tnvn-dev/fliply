import { createContext, useContext } from 'react';
import type { Card, Deck, Library, StudySession } from '../shared/model';
import type { LibraryStore } from '../features/decks/storage';

export type Panel =
  | { type: 'settings' | 'goal' | 'credits' }
  | { type: 'deckForm'; deck?: Deck }
  | { type: 'deckMenu'; deck: Deck }
  | { type: 'cardForm' | 'remove'; deck: Deck; card?: Card }
  | { type: 'cardMenu'; deck: Deck; card: Card }
  | { type: 'replace'; session: StudySession };

interface Workspace {
  store: LibraryStore;
  library: Library;
  decks: Deck[];
  cards: Card[];
  update: (change: (previous: Library) => Library) => Promise<void>;
  isSaving: boolean;
  open: (panel: Panel | null) => void;
  start: (session: StudySession) => void;
  hasStorageError: boolean;
  onLanguageSave: (isSaved: boolean) => void;
}

export const WorkspaceContext = createContext<Workspace | null>(null);

export function useWorkspace() {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw new Error('Missing workspace');
  return workspace;
}

export function navigate(page: 'home' | 'library' | 'saved' | 'study', deckId?: string) {
  location.hash = deckId ? `${page}/${encodeURIComponent(deckId)}` : page;
}
