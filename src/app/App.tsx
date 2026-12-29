import { useEffect, useMemo, useState } from 'react';
import { useLibrary } from './use-library';
import { useTranslation } from 'react-i18next';
import { TriangleAlert } from 'lucide-react';
import { catalog } from '../features/decks/catalog';
import { getDecks, restoreSession } from '../features/decks/library';
import type { LibraryStore } from '../features/decks/storage';
import { Home } from '../features/decks/Home';
import { CardLibrary } from '../features/decks/CardLibrary';
import { Study } from '../features/study/Study';
import type { Library, StudySession } from '../shared/model';
import { navigate, WorkspaceContext, type Panel } from './workspace';
import { Header } from './Header';
import { Panels } from './Panels';

interface Props { initialLibrary: Library; store: LibraryStore; hasLoadError?: boolean }

function reconcile(library: Library) {
  const ids = new Set(getDecks(catalog, library).flatMap(deck => deck.cards.map(card => card.id)));
  return restoreSession(library, id => ids.has(id));
}

export function App({ initialLibrary, store, hasLoadError = false }: Props) {
  const { t } = useTranslation();
  const [initial] = useState(() => reconcile(initialLibrary));
  const { library, update, isSaving, hasWriteError } = useLibrary(initial, store, hasLoadError);
  const [isLanguageSaved, setLanguageSaved] = useState(true);
  const [route, setRoute] = useState(location.hash);
  const [panel, open] = useState<Panel | null>(null);
  const decks = useMemo(() => getDecks(catalog, library), [library]);
  const cards = useMemo(() => decks.flatMap(deck => deck.cards), [decks]);
  const hasStorageError = hasLoadError || hasWriteError || !isLanguageSaved;
  const session = library.session;
  const [target, deckId] = route.slice(1).split('/');
  const page = target === 'study' && session ? 'study'
    : target === 'library' || target === 'saved' ? target : 'home';
  const selectedDeck = decks.find(deck => encodeURIComponent(deck.id) === deckId);

  useEffect(() => {
    function handleNavigation() {
      open(null);
      setRoute(location.hash);
      window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', handleNavigation);
    return () => window.removeEventListener('hashchange', handleNavigation);
  }, []);

  async function begin(next: StudySession) {
    if (next !== session) await update(previous => ({ ...previous, session: next }));
    open(null);
    navigate('study');
    window.scrollTo(0, 0);
  }

  function start(next: StudySession) {
    if (!next.cardIds.length) return;
    if (session && session.currentCardIndex < session.cardIds.length && session !== next) {
      open({ type: 'replace', session: next });
    } else begin(next);
  }

  return <WorkspaceContext.Provider value={{ library, decks, cards, update, open, store, start,
    isSaving, hasStorageError, onLanguageSave: setLanguageSaved }}>
    <Header page={page} />
    <main className={'shell page-' + page} aria-busy={isSaving}>
      {hasStorageError && <p role="alert" className="warning"><TriangleAlert />{t('common.warning')}</p>}
      {page === 'home' && <Home />}
      {(page === 'library' || page === 'saved') && <CardLibrary key={route}
        isSaved={page === 'saved'} deck={selectedDeck} />}
      {page === 'study' && session && <Study session={session} />}
    </main>
    {panel && <Panels key={panel.type} panel={panel} onBegin={begin} />}
  </WorkspaceContext.Provider>;
}
