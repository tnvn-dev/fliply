import { Bookmark } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useWorkspace } from '../app/workspace';
import { toggleStar } from '../features/decks/library';

export function BookmarkButton({ cardId }: { cardId: string }) {
  const { t } = useTranslation();
  const { library, update } = useWorkspace();
  const isSaved = library.starredCardIds.includes(cardId);
  return <button aria-pressed={isSaved} className="icon bookmark" aria-label={t(isSaved ? 'common.unstar' : 'common.star')}
    onClick={() => update(previous => toggleStar(previous, cardId))}>
    <Bookmark fill={isSaved ? 'currentColor' : 'none'} />
  </button>;
}
