import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Ellipsis, Layers3, Play, Plus, RotateCcw, Target } from 'lucide-react';
import { useWorkspace } from '../../app/workspace';
import { getDeckName, type Deck } from '../../shared/model';
import { Meter } from '../../shared/Meter';
import { countProgress, getDateKey, selectDailyCards, selectReviewCards, startSession } from '../study/progress';
import './home.css';

function DailyGoal() {
  const { t } = useTranslation();
  const { library, cards, start } = useWorkspace();
  const { session, goal } = library;
  const currentCount = library.studiedByDate[getDateKey()]?.length ?? 0;
  const canResume = session && session.currentCardIndex < session.cardIds.length;
  const hasFinished = currentCount >= goal;
  const label = t('home.today', { current: currentCount, count: goal });
  function handleStart() {
    start(canResume ? session : startSession(selectDailyCards(cards, library), 'daily'));
  }
  return <section className="hero">
    <div className="daily-goal">
      <h1>{t(hasFinished ? 'home.done' : 'home.greeting')}</h1>
      <div className="goal-row">
        <span className="goal-edit"><Target />{t('home.goal')}</span>
        <strong>{label}</strong>
      </div>
      <Meter label={t('home.goal')} text={label} value={currentCount} max={goal} />
      <button className="primary start" disabled={!cards.length} onClick={handleStart}>
        <Play fill="currentColor" size={18} />{t(canResume ? 'home.continue' : hasFinished ? 'home.more' : 'home.start')}
      </button>
    </div>
    <img className="hero-art" alt="" src={`${import.meta.env.BASE_URL}study-cat.svg`} />
  </section>;
}

function DeckTile({ deck }: { deck: Deck }) {
  const { t, i18n } = useTranslation();
  const { library, start, open } = useWorkspace();
  const name = getDeckName(deck, i18n.language);
  const [hasCoverError, setHasCoverError] = useState(false);
  const { knownCount, learnedCount } = countProgress(deck.cards, library.progressByCardId);
  const cardCount = deck.cards.length;
  const progress = `${knownCount}/${cardCount}`;
  const session = library.session;
  const canResume = session && session.deckId === deck.id && session.currentCardIndex < session.cardIds.length;
  function handleStudy() {
    if (!cardCount) open({ type: 'cardForm', deck });
    else start(canResume ? session : startSession(deck.cards, 'deck', deck.id));
  }
  return <article className="deck-tile">
    <div className="deck-cover">
      {deck.cover && !hasCoverError
        ? <img src={deck.cover} alt="" loading="lazy" decoding="async" onError={() => setHasCoverError(true)} />
        : <Layers3 className="custom-cover" />}
      <span className="deck-count"><Layers3 size={15} />{t('common.cards', { count: cardCount })}</span>
    </div>
    <button className="icon deck-options" aria-label={t('common.options', { name })}
      onClick={() => open({ type: 'deckMenu', deck })}><Ellipsis /></button>
    <div className="deck-info">
      <h3><a href={`#library/${encodeURIComponent(deck.id)}`} aria-label={t('decks.open', { name })}>{name}</a></h3>
      <div className="deck-bottom">
        <div className="deck-stats">
          <div className="row"><span>{t('common.learned')}</span><b>{learnedCount}</b></div>
          <div className="row"><span>{t('home.mastered')}</span><b>{progress}</b></div>
          <Meter label={t('home.mastered')} text={progress} value={knownCount} max={cardCount} />
        </div>
        <button className="icon deck-start" onClick={handleStudy}
          aria-label={cardCount ? t('home.studyDeck', { name }) : t('decks.addFirst')}>
          {cardCount ? <ArrowRight /> : <Plus />}
        </button>
      </div>
    </div>
  </article>;
}

export function Home() {
  const { t } = useTranslation();
  const { decks, cards, library, open, start } = useWorkspace();
  const reviewCards = selectReviewCards(cards, library.progressByCardId);
  return <>
    <DailyGoal />
    <section aria-labelledby="decks-title">
      <div className="row section-head">
        <h2 id="decks-title">{t('home.decks')}</h2>
        <button className="outline" onClick={() => open({ type: 'deckForm' })}><Plus />{t('decks.create')}</button>
      </div>
      {!cards.length && <p className="empty">{t(decks.length ? 'home.noCards' : 'home.noDecks')}</p>}
      <div className="deck-grid">{decks.map(deck => <DeckTile deck={deck} key={deck.id} />)}</div>
      {reviewCards.length > 0 && <button className="soft review-shortcut"
        onClick={() => start(startSession(reviewCards, 'review'))}><RotateCcw />{t('study.reviewOnly')} ({reviewCards.length})</button>}
    </section>
  </>;
}
