import { useLayoutEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight, Check, EyeOff, Info, KeyboardOff, Lightbulb, Mic, RefreshCw, Square,
} from 'lucide-react';
import { useWorkspace } from '../../app/workspace';
import type { Card, StudySession } from '../../shared/model';
import { BookmarkButton } from '../../shared/BookmarkButton';
import { PhotoView, photosById } from '../../shared/PhotoView';
import { PhotoCredit } from '../../shared/PhotoCredit';
import { audioByKey } from '../decks/catalog';
import { checkAnswer } from './answer';
import { advanceCard, getCardStatus, MASTERED_CORRECT_COUNT, recordResult } from './progress';
import { checkSpeechAnswer, cleanSpeechTranscript } from './speech';
import { playFeedback } from './feedback';
import type { SpeechErrorCode } from './speech-recognition';
import type { StudyMode } from './study-mode';
import { useSpeechRecognition } from './use-speech-recognition';
import { watchStudyViewport } from './study-viewport';
import { WordAudioButton } from './WordAudioButton';

const SPEECH_ERROR_KEYS: Record<SpeechErrorCode, string> = {
  unsupported: 'study.speechUnsupported',
  permission: 'study.speechPermission',
  'no-speech': 'study.speechNoSpeech',
  network: 'study.speechNetwork',
  failed: 'study.speechFailed',
};

type SpeakError = 'incorrect' | 'no-speech';

interface Props {
  card: Card;
  outcome: StudySession['outcome'];
  studyMode: StudyMode;
  onAnswerStart: () => void;
  onNext: () => void;
}

export function Flashcard({ card, outcome, studyMode, onAnswerStart, onNext }: Props) {
  const { t } = useTranslation();
  const { library, update, isSaving } = useWorkspace();
  const [hasHint, setHint] = useState(false);
  const [isCreditOpen, setCreditOpen] = useState(false);
  const [error, setError] = useState<'empty' | 'incorrect'>();
  const [heardText, setHeardText] = useState('');
  const [speakError, setSpeakError] = useState<SpeakError>();
  const input = useRef<HTMLInputElement>(null);
  const micButton = useRef<HTMLButtonElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const progress = library.progressByCardId[card.id];
  const photo = photosById.get(card.imageId);
  const audioUrl = card.audioId ? audioByKey.get(card.audioId) : undefined;
  const isCorrect = outcome === 'correct';
  const isSpeakMode = studyMode === 'speak';
  const hintLabel = t(hasHint ? 'study.hideIpaHint' : 'study.showIpaHint');

  const {
    isSupported, canUseOnDeviceFallback, status: speechStatus, isListening, error: recognitionError,
    start, stop, cancel, clearError,
  } = useSpeechRecognition({
    onTranscript: handleSpeechTranscript,
    isEnabled: !outcome && isSpeakMode,
    resetKey: card.id,
  });
  const [isSmallScreen, setSmallScreen] = useState(false);

  const speechErrorKey = !isSupported ? 'study.speechUnsupported'
    : recognitionError === 'network' ? (canUseOnDeviceFallback ? 'study.speechNetworkLocal' : 'study.speechNetwork')
    : recognitionError ? SPEECH_ERROR_KEYS[recognitionError]
    : speakError === 'incorrect' ? 'study.incorrect'
    : speakError === 'no-speech' ? 'study.speechNoSpeech'
    : undefined;
  const statusText = speechStatus === 'preparing' ? t('study.speechPreparing')
    : isListening ? t('study.listening')
    : heardText ? t('study.speechHeard', { text: heardText })
    : speechErrorKey ? ''
    : t('study.speakPrompt');
  const micLabel = t(isListening ? 'study.speakStop' : 'study.speakStart');

  useLayoutEffect(() => {
    const media = window.matchMedia('(max-width: 640px), (max-height: 480px)');
    setSmallScreen(media.matches);
    const sync = () => setSmallScreen(media.matches);
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    if (outcome) {
      nextButton.current?.focus({ preventScroll: true });
      return;
    }
    if (isSpeakMode) {
      if (window.matchMedia('(pointer: fine)').matches) micButton.current?.focus({ preventScroll: true });
      return;
    }
    if (input.current) {
      if (window.matchMedia('(pointer: fine)').matches) input.current.focus({ preventScroll: true });
      return watchStudyViewport(input.current);
    }
  }, [outcome, isSpeakMode]);

  // Keep the keyboard open when tapping a hint or checking an incorrect guess.
  function handleActionPress(event: MouseEvent<HTMLButtonElement>) {
    if (document.activeElement === input.current) event.preventDefault();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || !input.current) return;
    onAnswerStart();
    const result = checkAnswer(card.word, input.current.value);
    if (result !== 'correct') {
      setError(result);
      playFeedback('incorrect');
      input.current.focus({ preventScroll: true });
      return;
    }
    playFeedback('correct');
    update(previous => recordResult(previous, card.id, result));
  }

  function handleSpeechTranscript(alternatives: readonly string[]) {
    if (outcome || isSaving) return;
    const result = checkSpeechAnswer(card.word, alternatives);
    const heard = alternatives.map(cleanSpeechTranscript).find(Boolean) ?? '';
    if (result === 'correct') {
      setHeardText(heard);
      setSpeakError(undefined);
      playFeedback('correct');
      update(previous => recordResult(previous, card.id, 'correct'));
      return;
    }
    if (result === 'incorrect') {
      setHeardText(heard);
      setSpeakError('incorrect');
      playFeedback('incorrect');
      return;
    }
    setHeardText('');
    setSpeakError('no-speech');
  }

  function handleMicPress() {
    if (isSaving || !isSupported) return;
    onAnswerStart();
    if (isListening) {
      stop();
      return;
    }
    clearError();
    setHeardText('');
    setSpeakError(undefined);
    start();
  }

  function handleFlip() {
    cancel();
    onAnswerStart();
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
        {/* Mastery counter is hidden for now; keep it so it can return later. */}
        <span className="correct-count" hidden>{t('study.correctCount', {
          current: progress?.correctCount ?? 0, total: MASTERED_CORRECT_COUNT,
        })}</span>
        <BookmarkButton cardId={card.id} />
      </div>
      {!outcome && (isSpeakMode ? <div className="guess speak">
        {!isSmallScreen && <button ref={micButton} type="button" className="mic" data-listening={isListening}
          aria-label={micLabel} title={micLabel}
          aria-describedby={statusText ? 'speak-status' : undefined}
          disabled={isSaving || !isSupported} onClick={handleMicPress}>
          {isListening ? <Square /> : <Mic />}
        </button>}
        {card.ipa && <button type="button" className="soft hint" aria-expanded={hasHint} title={hintLabel}
          aria-label={hintLabel} aria-describedby={hasHint ? 'ipa-hint' : undefined}
          onClick={() => setHint(!hasHint)}>
          {hasHint ? <EyeOff /> : <Lightbulb />}<span>{t('study.hint')}</span>
        </button>}
        <WordAudioButton word={card.word} audioUrl={audioUrl} resetKey={card.id} />
        {hasHint && <span className="ipa" id="ipa-hint" lang="en">{card.ipa}</span>}
        <div className="speak-messages">
          <p className="speak-status" id="speak-status" role="status" aria-live="polite"
            data-status={isListening ? 'listening' : heardText ? 'heard' : 'prompt'}>{statusText}</p>
          {speechErrorKey && <p role="alert" id="answer-error">{t(speechErrorKey)}</p>}
        </div>
      </div> : <form className="guess" id="guess" onSubmit={handleSubmit}>
        <input ref={input} type="text" lang="en" autoCapitalize="none" autoComplete="off" autoCorrect="off"
          spellCheck={false} enterKeyHint="done" aria-label={t('study.prompt')} placeholder={t('study.prompt')}
          aria-invalid={!!error} aria-describedby={error ? 'answer-error' : undefined} onChange={() => setError(undefined)} />
        {card.ipa && <button type="button" className="soft hint" aria-expanded={hasHint} title={hintLabel}
          aria-label={hintLabel} aria-describedby={hasHint ? 'ipa-hint' : undefined}
          onMouseDown={handleActionPress} onClick={() => setHint(!hasHint)}>
          {hasHint ? <EyeOff /> : <Lightbulb />}<span>{t('study.hint')}</span>
        </button>}
        <WordAudioButton word={card.word} audioUrl={audioUrl} resetKey={card.id}
          className="soft audio" />
        <button type="button" className="icon hide-keyboard" aria-label={t('study.hideKeyboard')}
          onMouseDown={handleActionPress} onClick={() => input.current?.blur()}><KeyboardOff /></button>
        {hasHint && <span className="ipa" id="ipa-hint" lang="en">{card.ipa}</span>}
        {error && <p role="alert" id="answer-error">{t(`study.${error}`)}</p>}
      </form>)}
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
        <div className="answer-word">
          <h2 lang="en">{card.word}</h2>
          <WordAudioButton word={card.word} audioUrl={audioUrl} resetKey={card.id}
            className="soft audio audio-answer" />
        </div>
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
          {!isSpeakMode && <button className="primary" type="submit" form="guess" disabled={isSaving} onMouseDown={handleActionPress}>
            <Check />{t('study.check')}
          </button>}
          {isSpeakMode && isSmallScreen && <button type="button" className="primary mic-action" data-listening={isListening}
            disabled={isSaving || !isSupported} onClick={handleMicPress}>
            {isListening ? <Square /> : <Mic />}{t(isListening ? 'study.speakStop' : 'study.speakStart')}
          </button>}
        </>}
      </div>
      {photo && isCreditOpen && <div className="attribution"><PhotoCredit photo={photo} /></div>}
    </article>
    {!outcome && <p id="flip-help">{t('study.flipHelp')}</p>}
  </>;
}
