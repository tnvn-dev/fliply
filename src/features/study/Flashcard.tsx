import { useLayoutEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Check, EyeOff, Info, KeyboardOff, Lightbulb, RefreshCw } from 'lucide-react';
import { useWorkspace } from '../../app/workspace';
import type { Card, StudySession } from '../../shared/model';
import { BookmarkButton } from '../../shared/BookmarkButton';
import { PhotoView, photosById } from '../../shared/PhotoView';
import { PhotoCredit } from '../../shared/PhotoCredit';
import { checkAnswer } from './answer';
import { advanceCard, getCardStatus, MASTERED_CORRECT_COUNT, recordResult } from './progress';
import { watchStudyViewport } from './study-viewport';

interface Props {
  card: Card;
  outcome: StudySession['outcome'];
  onNext: () => void;
}

export function Flashcard({ card, outcome, onNext }: Props) {
  const { t } = useTranslation();
  const { library, update, isSaving } = useWorkspace();
  const [hasHint, setHint] = useState(false);
  const [isCreditOpen, setCreditOpen] = useState(false);
  const [error, setError] = useState<'empty' | 'incorrect'>();
  const input = useRef<HTMLInputElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const progress = library.progressByCardId[card.id];
  const photo = photosById.get(card.imageId);
  const isCorrect = outcome === 'correct';
  const hintLabel = t(hasHint ? 'study.hideIpaHint' : 'study.showIpaHint');

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    if (outcome) nextButton.current?.focus({ preventScroll: true });
    else if (input.current) {
      if (window.matchMedia('(pointer: fine)').matches) input.current.focus({ preventScroll: true });
      return watchStudyViewport(input.current);
    }
  }, [outcome]);

  // Keep the keyboard open when tapping a hint or checking an incorrect guess.
  function handleActionPress(event: MouseEvent<HTMLButtonElement>) {
    if (document.activeElement === input.current) event.preventDefault();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || !input.current) return;
    const result = checkAnswer(card.word, input.current.value);
    if (result !== 'correct') {
      setError(result);
      input.current.focus({ preventScroll: true });
      return;
    }
    update(previous => recordResult(previous, card.id, result));
  }

  function handleFlip() {
    update(previous => recordResult(previous, card.id, 'skipped'));
  }

  function handleNext() {
    onNext();
    update(previous => advanceCard(previous, card.id));
  }

  return <>
    <article className="flashcard">
      <div className="row flash-tools">
        <span className="part">{card.partOfSpeech && t(`pos.${card.partOfSpeech}`, { defaultValue: card.partOfSpeech })}</span>
        <span className="correct-count">{t('study.correctCount', {
          current: progress?.correctCount ?? 0, total: MASTERED_CORRECT_COUNT,
        })}</span>
        <BookmarkButton cardId={card.id} />
      </div>
      {!outcome && <form className="guess" id="guess" onSubmit={handleSubmit}>
        <input ref={input} type="text" lang="en" autoCapitalize="none" autoComplete="off" autoCorrect="off"
          spellCheck={false} enterKeyHint="done" aria-label={t('study.prompt')} placeholder={t('study.prompt')}
          aria-invalid={!!error} aria-describedby={error ? 'answer-error' : undefined} onChange={() => setError(undefined)} />
        {card.ipa && <button type="button" className="soft hint" aria-expanded={hasHint} title={hintLabel}
          aria-label={hintLabel} aria-describedby={hasHint ? 'ipa-hint' : undefined}
          onMouseDown={handleActionPress} onClick={() => setHint(!hasHint)}>
          {hasHint ? <EyeOff /> : <Lightbulb />}<span>{t('study.hint')}</span>
        </button>}
        <button type="button" className="icon hide-keyboard" aria-label={t('study.hideKeyboard')}
          onMouseDown={handleActionPress} onClick={() => input.current?.blur()}><KeyboardOff /></button>
        {hasHint && <span className="ipa" id="ipa-hint" lang="en">{card.ipa}</span>}
        {error && <p role="alert" id="answer-error">{t(`study.${error}`)}</p>}
      </form>}
      <div className="visual">
        <PhotoView imageId={card.imageId} alt={outcome ? undefined : t('study.photoAlt')} />
        {photo && <button className="icon info" aria-expanded={isCreditOpen} aria-label={t('study.credit')}
          onClick={() => setCreditOpen(!isCreditOpen)}><Info size={18} /></button>}
      </div>
      {outcome && <div className="answer" role="status">
        <p className={isCorrect ? 'correct' : 'skipped'}>
          {isCorrect ? <Check size={17} /> : <RefreshCw size={16} />}
          {isCorrect ? t('study.correct', { status: t(`common.${getCardStatus(progress)}`) }) : t('study.skipped')}
        </p>
        <h2 lang="en">{card.word}</h2>
        {card.ipa && <p className="ipa" lang="en">{card.ipa}</p>}
        <h3 lang="vi">{card.meaningVi}</h3>
        {card.example && <p lang="en">{card.example}</p>}
        {card.translation && <p lang="vi">{card.translation}</p>}
      </div>}
      <div className="study-actions">
        {outcome ? <button key="next" ref={nextButton} className="primary" disabled={isSaving} onClick={handleNext}>
          {t('study.next')}<ArrowRight />
        </button> : <>
          <button type="button" className="outline" onMouseDown={handleActionPress} onClick={handleFlip}
            disabled={isSaving} aria-describedby="flip-help"><RefreshCw />{t('study.flip')}</button>
          <button className="primary" type="submit" form="guess" disabled={isSaving} onMouseDown={handleActionPress}>
            <Check />{t('study.check')}
          </button>
        </>}
      </div>
      {photo && isCreditOpen && <div className="attribution"><PhotoCredit photo={photo} /></div>}
    </article>
    {!outcome && <p id="flip-help">{t('study.flipHelp')}</p>}
  </>;
}
