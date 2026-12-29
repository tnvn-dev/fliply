import type { Card, CardProgress, Library, Progress, StudySession } from '../../shared/model';
import type { checkAnswer } from './answer';

export const MASTERED_CORRECT_COUNT = 20;

export function getDateKey(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function getStreak(studiedByDate: Library['studiedByDate'], today = new Date()) {
  const cursor = new Date(today);
  if (!studiedByDate[getDateKey(cursor)]?.length) cursor.setDate(cursor.getDate() - 1);
  let dayCount = 0;
  while (studiedByDate[getDateKey(cursor)]?.length) {
    dayCount++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return dayCount;
}

export function getCardStatus(progress?: CardProgress): 'new' | 'learned' | 'known' {
  const count = progress?.correctCount ?? 0;
  if (count >= MASTERED_CORRECT_COUNT) return 'known';
  if (count > 0) return 'learned';
  return 'new';
}

export function countProgress(cards: Card[], progress: Progress) {
  let knownCount = 0;
  let learnedCount = 0;
  for (const card of cards) {
    const status = getCardStatus(progress[card.id]);
    if (status === 'known') knownCount++;
    if (status === 'learned') learnedCount++;
  }
  return { knownCount, learnedCount };
}

// Skipping queues a review independently of how many answers have been earned.
export function selectReviewCards(cards: Card[], progress: Progress) {
  return cards.filter(card => progress[card.id]?.shouldReview);
}

export function getSessionResults(cards: Card[], progress: Progress) {
  const skippedCards = selectReviewCards(cards, progress);
  const skipped = new Set(skippedCards);
  const { learnedCount, knownCount } = countProgress(cards.filter(card => !skipped.has(card)), progress);
  return { skippedCards, learnedCount, knownCount, correctCount: learnedCount + knownCount };
}

export function selectDailyCards(cards: Card[], library: Library, dateKey = getDateKey()) {
  const alreadyStudied = new Set(library.studiedByDate[dateKey]);
  const remainingCount = library.goal - alreadyStudied.size;
  const priority = { new: 1, learned: 2, known: 3 };
  const rank = (card: Card) => {
    const progress = library.progressByCardId[card.id];
    return progress?.shouldReview ? 0 : priority[getCardStatus(progress)];
  };
  const remaining = cards.filter(card => !alreadyStudied.has(card.id));
  return (remaining.length ? remaining : [...cards]).sort((a, b) => rank(a) - rank(b))
    .slice(0, remainingCount > 0 ? remainingCount : library.goal);
}

export function startSession(cards: Card[], mode: StudySession['mode'], deckId?: string): StudySession {
  return { cardIds: cards.map(card => card.id), mode, deckId, currentCardIndex: 0 };
}

export function recordResult(library: Library, cardId: string, result: ReturnType<typeof checkAnswer> | 'skipped',
  dateKey = getDateKey()): Library {
  const { session, progressByCardId, studiedByDate } = library;
  if (!session || session.outcome || session.cardIds[session.currentCardIndex] !== cardId) return library;
  if (result !== 'correct' && result !== 'skipped') return library;

  const previous = progressByCardId[cardId] ?? { correctCount: 0 };
  const progress = result === 'correct'
    ? { correctCount: Math.min(previous.correctCount + 1, MASTERED_CORRECT_COUNT) }
    : { ...previous, shouldReview: true };
  const todayIds = studiedByDate[dateKey] ?? [];
  return {
    ...library,
    progressByCardId: { ...progressByCardId, [cardId]: progress },
    studiedByDate: result === 'correct' && !todayIds.includes(cardId)
      ? { ...studiedByDate, [dateKey]: [...todayIds, cardId] } : studiedByDate,
    session: { ...session, outcome: result },
  };
}

export function advanceCard(library: Library, cardId: string): Library {
  const { session } = library;
  if (!session?.outcome || session.cardIds[session.currentCardIndex] !== cardId) return library;
  return { ...library, session: { ...session, outcome: undefined, currentCardIndex: session.currentCardIndex + 1 } };
}

export function shuffleRemaining(session: StudySession): StudySession {
  const cardIds = [...session.cardIds];
  const start = session.currentCardIndex + (session.outcome ? 1 : 0);
  for (let i = cardIds.length - 1; i > start; i--) {
    const target = start + Math.floor(Math.random() * (i - start + 1));
    [cardIds[i], cardIds[target]] = [cardIds[target], cardIds[i]];
  }
  return { ...session, cardIds };
}
