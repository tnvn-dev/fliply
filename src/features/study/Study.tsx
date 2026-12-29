import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Check, EyeOff, Image, Info, RefreshCw, RotateCcw, Shuffle } from 'lucide-react';
import { useWorkspace } from '../../app/workspace';
import { getDeckName, type Card, type Grade, type StudySession } from '../../shared/model';
import { BookmarkButton } from '../../shared/BookmarkButton';
import { PhotoView, photosById } from '../../shared/PhotoView';
import { PhotoCredit } from '../../shared/PhotoCredit';
import { Meter } from '../../shared/Meter';
import { gradeCard, shuffleRemaining } from './progress';
import { Results } from './Results';
import './study.css';

export function Study({ session }: { session: StudySession }) {
  const { t, i18n } = useTranslation();
  const { decks, cards, update } = useWorkspace();
  const [hasShuffled, setShuffled] = useState(false);
  const deck = decks.find(item => item.id === session.deckId);
  const { cardIds, currentCardIndex } = session;
  const currentCardId = cardIds[currentCardIndex];
  const currentCard = cards.find(card => card.id === currentCardId);
  const title = deck ? getDeckName(deck, i18n.language) : t(session.mode === 'daily' ? 'study.daily'
    : session.mode === 'review' ? 'study.reviewTitle' : 'library.selection');
  if (!currentCard) return <Results session={session} deck={deck} />;
  const label = t('study.progress', { current: currentCardIndex + 1, total: cardIds.length });
  function handleShuffle() {
    const shuffled = shuffleRemaining(session);
    update(previous => ({ ...previous, session: shuffled }));
    setShuffled(true);
  }
  return <section className="study">
    <div className="row study-head">
      <a className="icon" href="#home" aria-label={t('study.leave')}><ArrowLeft /></a>
      <h1>{title}</h1>
      <button className="icon" disabled={currentCardIndex + 1 === cardIds.length}
        onClick={handleShuffle} aria-label={t('study.shuffle')} title={t('study.shuffle')}><Shuffle /></button>
    </div>
    <div className="inline study-progress">
      <span aria-live="polite">{label}</span>
      <Meter value={currentCardIndex + 1} max={cardIds.length} label={title} text={label} />
    </div>
    {hasShuffled && <p className="notice" role="status">{t('study.shuffled')}</p>}
    <Flashcard key={currentCardId} card={currentCard} onGrade={grade => {
      setShuffled(false);
      update(previous => gradeCard(previous, currentCardId, grade));
    }} />
  </section>;
}

function Flashcard({ card, onGrade }: { card: Card; onGrade: (grade: Grade) => void }) {
  const { t } = useTranslation();
  const [isFlipped, setFlipped] = useState(false);
  const [hasHint, setHint] = useState(false);
  const [isCreditOpen, setCreditOpen] = useState(false);
  const photo = photosById.get(card.imageId);
  const actions = useRef<HTMLDivElement>(null);
  const isVisible = isFlipped || hasHint;
  useEffect(() => {
    actions.current?.querySelector('button')?.focus({ preventScroll: true });
  }, [isFlipped]);
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return <>
    <article className={isFlipped ? 'flashcard flipped' : 'flashcard'}>
      <div className="row flash-tools">
        <span className="part">{card.partOfSpeech && t(`pos.${card.partOfSpeech}`, { defaultValue: card.partOfSpeech })}</span>
        <BookmarkButton cardId={card.id} />
      </div>
      <div className="recall">
        <h2 lang="en">{card.word}</h2>
        <div className={'visual' + (isVisible ? ' shown' : '')}>
          {isVisible ? <>
            <PhotoView imageId={card.imageId} />
            {photo && <button className="icon info" aria-expanded={isCreditOpen} aria-label={t('study.credit')}
              onClick={() => setCreditOpen(!isCreditOpen)}><Info size={18} /></button>}
          </> : <p>{t('study.recall')}</p>}
        </div>
        {isVisible && photo && isCreditOpen && <div className="attribution"><PhotoCredit photo={photo} /></div>}
        {isFlipped ? <div className="answer" aria-live="polite">
          <h3 lang="vi">{card.meaningVi}</h3>
          {card.example && <p lang="en">{card.example}</p>}
          {card.translation && <p lang="vi">{card.translation}</p>}
        </div> : <button className="soft hint" aria-expanded={hasHint} onClick={() => setHint(!hasHint)}>
          {hasHint ? <EyeOff /> : <Image />}{t(hasHint ? 'study.hidePhotoHint' : 'study.showPhotoHint')}
        </button>}
      </div>
    </article>
    <div className="grade-actions" ref={actions}>
      {isFlipped ? <>
        <button className="retry" onClick={() => onGrade('review')}><RotateCcw />{t('study.review')}</button>
        <button className="success" onClick={() => onGrade('known')}><Check />{t('study.known')}</button>
      </> : <button className="primary" onClick={() => setFlipped(true)}><RefreshCw />{t('study.flip')}</button>}
    </div>
  </>;
}
