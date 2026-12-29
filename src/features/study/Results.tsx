import { useTranslation } from 'react-i18next';
import { Check, RefreshCw, RotateCcw, Trophy } from 'lucide-react';
import type { Deck, StudySession } from '../../shared/model';
import { useWorkspace } from '../../app/workspace';
import { countGrades, selectReviewCards, startSession } from './progress';

export function Results({ session, deck }: { session: StudySession; deck?: Deck }) {
  const { t } = useTranslation();
  const { cards, library, start } = useWorkspace();
  const byId = new Map(cards.map(card => [card.id, card]));
  const studied = session.cardIds.map(id => byId.get(id)!);
  const { knownCount, reviewCount } = countGrades(studied, library.progressByCardId);
  const missed = selectReviewCards(studied, library.progressByCardId);
  return <section className="results stack">
    <div className="trophy"><Trophy size={38} /></div>
    <h1>{t('study.end')}</h1>
    <p>{reviewCount ? t('study.summary', { known: knownCount, total: studied.length }) : t('study.perfect')}</p>
    <div className="inline totals">
      <span><Check />{t('common.known')} <b>{knownCount}</b></span>
      <span><RotateCcw />{t('common.review')} <b>{reviewCount}</b></span>
    </div>
    {reviewCount > 0 && <button className="primary"
      onClick={() => start(startSession(missed, 'review', deck?.id))}><RotateCcw />{t('study.reviewOnly')}</button>}
    <button className={reviewCount ? 'outline' : 'primary'}
      onClick={() => start(startSession(deck?.cards ?? studied, deck ? 'deck' : session.mode, deck?.id))}>
      <RefreshCw />{t(deck ? 'study.again' : 'study.againSet')}
    </button>
    <a href="#home" className="soft">{t('study.finish')}</a>
  </section>;
}
