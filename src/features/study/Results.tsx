import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpenCheck, Check, RefreshCw, RotateCcw, Trophy } from 'lucide-react';
import type { Deck, StudySession } from '../../shared/model';
import { useWorkspace } from '../../app/workspace';
import { getSessionResults, MASTERED_CORRECT_COUNT, startSession } from './progress';
import { playFeedback } from './feedback';

export function Results({ session, deck }: { session: StudySession; deck?: Deck }) {
  const { t } = useTranslation();
  const { cards, library, start } = useWorkspace();
  const byId = new Map(cards.map(card => [card.id, card]));
  const studied = session.cardIds.map(id => byId.get(id)!);
  const { correctCount, learnedCount, knownCount, skippedCards } = getSessionResults(studied, library.progressByCardId);
  const hasSkipped = skippedCards.length > 0;
  useEffect(() => { playFeedback('complete'); }, []);
  return <section className="results stack">
    <div className="trophy"><Trophy size={38} /></div>
    <h1>{t('study.end')}</h1>
    <p>{t('study.summary', { correct: correctCount, total: studied.length })}</p>
    <div className="inline totals">
      <span><BookOpenCheck />{t('common.learned')} <b>{learnedCount}</b></span>
      <span><Check />{t('common.known')} <b>{knownCount}</b></span>
      <span><RotateCcw />{t('study.skipped')} <b>{skippedCards.length}</b></span>
    </div>
    <p>{t('study.threshold', { total: MASTERED_CORRECT_COUNT })}</p>
    {hasSkipped && <button className="primary"
      onClick={() => start(startSession(skippedCards, 'review', deck?.id))}><RotateCcw />{t('study.reviewOnly')}</button>}
    <button className={hasSkipped ? 'outline' : 'primary'}
      onClick={() => start(startSession(deck?.cards ?? studied, deck ? 'deck' : session.mode, deck?.id))}>
      <RefreshCw />{t(deck ? 'study.again' : 'study.againSet')}
    </button>
    <a href="#home" className="soft">{t('study.finish')}</a>
  </section>;
}
