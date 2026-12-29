import type { Card, Library, Progress, Grade, StudySession } from '../../shared/model';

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

export function countGrades(cards: Card[], progress: Progress) {
  let knownCount = 0;
  let reviewCount = 0;
  for (const card of cards) {
    if (progress[card.id] === 'known') knownCount++;
    else if (progress[card.id] === 'review') reviewCount++;
  }
  return { knownCount, reviewCount, newCount: cards.length - knownCount - reviewCount };
}

export function selectReviewCards(cards: Card[], progress: Progress) {
  return cards.filter(card => progress[card.id] === 'review');
}

// Prefer unseen-today cards, and surface missed cards before new ones.
export function selectDailyCards(cards: Card[], library: Library, dateKey = getDateKey()) {
  const alreadyStudied = new Set(library.studiedByDate[dateKey]);
  const remainingCount = library.goal - alreadyStudied.size;
  const priority: Record<string, number> = { review: 0, new: 1, known: 2 };
  const rank = (card: Card) => priority[library.progressByCardId[card.id] ?? 'new'];
  const remaining = cards.filter(card => !alreadyStudied.has(card.id));
  return (remaining.length ? remaining : [...cards]).sort((a, b) => rank(a) - rank(b))
    .slice(0, remainingCount > 0 ? remainingCount : library.goal);
}

export function startSession(cards: Card[], mode: StudySession['mode'], deckId?: string): StudySession {
  return { cardIds: cards.map(card => card.id), mode, deckId, currentCardIndex: 0 };
}

export function gradeCard(library: Library, cardId: string, grade: Grade, dateKey = getDateKey()): Library {
  const session = library.session;
  if (!session || session.cardIds[session.currentCardIndex] !== cardId) return library;
  const todayIds = new Set(library.studiedByDate[dateKey]);
  todayIds.add(cardId);
  return {
    ...library,
    progressByCardId: { ...library.progressByCardId, [cardId]: grade },
    studiedByDate: { ...library.studiedByDate, [dateKey]: [...todayIds] },
    session: { ...session, currentCardIndex: session.currentCardIndex + 1 },
  };
}

export function shuffleRemaining(session: StudySession): StudySession {
  const cardIds = [...session.cardIds];
  const start = session.currentCardIndex;
  for (let i = cardIds.length - 1; i > start; i--) {
    const target = start + Math.floor(Math.random() * (i - start + 1));
    [cardIds[i], cardIds[target]] = [cardIds[target], cardIds[i]];
  }
  return { ...session, cardIds };
}
