import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Keyboard, Mic, Shuffle } from 'lucide-react';
import { useWorkspace } from '../../app/workspace';
import { getDeckName, type StudySession } from '../../shared/model';
import { Meter } from '../../shared/Meter';
import { shuffleRemaining } from './progress';
import { Flashcard } from './Flashcard';
import { Results } from './Results';
import { readStudyMode, saveStudyMode, type StudyMode } from './study-mode';
import './study.css';

export function Study({ session }: { session: StudySession }) {
  const { t, i18n } = useTranslation();
  const { decks, cards, update, isSaving } = useWorkspace();
  const [hasShuffled, setShuffled] = useState(false);
  const deck = decks.find(item => item.id === session.deckId);
  const { cardIds, currentCardIndex, outcome } = session;
  const currentCardId = cardIds[currentCardIndex];
  const currentCard = cards.find(card => card.id === currentCardId);
  // The answer mode is picked once when a session starts; mid-session resumes keep the stored choice.
  const [chosenMode, setChosenMode] = useState<StudyMode>();
  const isSessionStart = currentCardIndex === 0 && !outcome;
  const studyMode = chosenMode ?? readStudyMode();
  const title = deck ? getDeckName(deck, i18n.language) : t(session.mode === 'daily' ? 'study.daily'
    : session.mode === 'review' ? 'study.reviewTitle' : 'library.selection');
  if (!currentCard) return <Results session={session} deck={deck} />;
  function handleShuffle() {
    update(previous => previous.session === session
      ? { ...previous, session: shuffleRemaining(session) } : previous);
    setShuffled(true);
  }
  function handleStudyModeChange(nextStudyMode: StudyMode) {
    if (nextStudyMode === studyMode) return;
    setChosenMode(nextStudyMode);
    saveStudyMode(nextStudyMode);
  }
  // Once the learner answers with the default mode, treat that as the pick so the picker steps aside.
  function handleAnswerStart() {
    setChosenMode(current => current ?? readStudyMode());
  }
  return <section className="study">
    <div className="row study-head">
      <a className="icon" href="#home" aria-label={t('study.leave')}><ArrowLeft /></a>
      <button className="icon" disabled={isSaving || currentCardIndex + (outcome ? 2 : 1) >= cardIds.length}
        onClick={handleShuffle} aria-label={t('study.shuffle')} title={t('study.shuffle')}><Shuffle /></button>
    </div>
    {isSessionStart && chosenMode === undefined && <div className="mode-picker" role="group" aria-label={t('study.mode')}>
      <button type="button" aria-pressed={studyMode === 'type'} onClick={() => handleStudyModeChange('type')}>
        <Keyboard />{t('study.typeMode')}
      </button>
      <button type="button" aria-pressed={studyMode === 'speak'} onClick={() => handleStudyModeChange('speak')}>
        <Mic />{t('study.speakMode')}
      </button>
    </div>}
    {hasShuffled && <p className="notice" role="status">{t('study.shuffled')}</p>}
    {/* Progress counter is hidden for now; keep the markup so it can return later. */}
    <div className="inline study-progress" hidden>
      <span aria-live="polite">{t('study.progress', { current: currentCardIndex + 1, total: cardIds.length })}</span>
      <Meter value={currentCardIndex + 1} max={cardIds.length} label={title} text={title} />
    </div>
    <Flashcard key={currentCardId} card={currentCard} outcome={outcome} studyMode={studyMode}
      onAnswerStart={handleAnswerStart} onNext={() => setShuffled(false)} />
  </section>;
}
