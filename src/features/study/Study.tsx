import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Shuffle } from 'lucide-react';
import { useWorkspace } from '../../app/workspace';
import { getDeckName, type StudySession } from '../../shared/model';
import { Meter } from '../../shared/Meter';
import { shuffleRemaining } from './progress';
import { Flashcard } from './Flashcard';
import { Results } from './Results';
import './study.css';

export function Study({ session }: { session: StudySession }) {
  const { t, i18n } = useTranslation();
  const { decks, cards, update, isSaving } = useWorkspace();
  const [hasShuffled, setShuffled] = useState(false);
  const deck = decks.find(item => item.id === session.deckId);
  const { cardIds, currentCardIndex, outcome } = session;
  const currentCardId = cardIds[currentCardIndex];
  const currentCard = cards.find(card => card.id === currentCardId);
  const title = deck ? getDeckName(deck, i18n.language) : t(session.mode === 'daily' ? 'study.daily'
    : session.mode === 'review' ? 'study.reviewTitle' : 'library.selection');
  if (!currentCard) return <Results session={session} deck={deck} />;
  const label = t('study.progress', { current: currentCardIndex + 1, total: cardIds.length });
  function handleShuffle() {
    update(previous => previous.session === session
      ? { ...previous, session: shuffleRemaining(session) } : previous);
    setShuffled(true);
  }
  return <section className="study">
    <div className="row study-head">
      <a className="icon" href="#home" aria-label={t('study.leave')}><ArrowLeft /></a>
      <h1>{title}</h1>
      <button className="icon" disabled={isSaving || currentCardIndex + (outcome ? 2 : 1) >= cardIds.length}
        onClick={handleShuffle} aria-label={t('study.shuffle')} title={t('study.shuffle')}><Shuffle /></button>
    </div>
    <div className="inline study-progress">
      <span aria-live="polite">{label}</span>
      <Meter value={currentCardIndex + 1} max={cardIds.length} label={title} text={label} />
    </div>
    {hasShuffled && <p className="notice" role="status">{t('study.shuffled')}</p>}
    <Flashcard key={currentCardId} card={currentCard} outcome={outcome} onNext={() => setShuffled(false)} />
  </section>;
}
