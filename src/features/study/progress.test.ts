import { createLibrary, type Card, type Library } from '../../shared/model';
import { checkAnswer } from './answer';
import { advanceCard, countProgress, getCardStatus, getDateKey, getSessionResults, getStreak, recordResult,
  selectDailyCards, selectReviewCards, shuffleRemaining, startSession } from './progress';

const cards: Card[] = ['a', 'b', 'c'].map(id => ({
  id, word: id, meaningVi: id, imageId: id, partOfSpeech: 'n',
}));
const today = '2026-01-01';

function start(): Library {
  return { ...createLibrary(), session: startSession(cards, 'deck', 'one') };
}

describe('answer matching', () => {
  it.each([
    ['air conditioner', '  AIR   Conditioner '], ['MP3 player', 'mp3 player'], ['television/TV', 'tv'],
    ['fridge/refrigerator', 'fridge'], ['fridge/refrigerator', 'refrigerator'], ['dad/daddy', 'daddy'],
    ['granddad/grandad', 'grandad'], ['pen-friend', 'Pen friend'], ["newsagent's", 'newsagent’s'],
    ["newsagent's", 'newsagents'], ['a.m.', 'AM'], ['p.m.', 'p.m.'], ['p.m.', 'P. M.'],
  ])('accepts %s when entered as %s', (word, answer) => {
    expect(checkAnswer(word, answer)).toBe('correct');
  });

  it.each([
    ['a.m.', 'PM'], ['am', 'a.m.'], ['PC', 'P C'],
    ['man', 'men'], ['woman', 'women'], ['bus stop', 'bus station'], ['MP3 player', 'mp player'],
    ['TV/television', 'tele'], ['iron', 'irons'], ['gas cooker', 'gas stove'], ['dad/daddy', '/'],
  ])('does not give credit for %s when entered as %s', (word, answer) => {
    expect(checkAnswer(word, answer)).toBe('incorrect');
  });
  it('rejects whitespace even with malformed alternatives', () => {
    expect(checkAnswer('word/', '   ')).toBe('empty');
  });
});

describe('study sessions', () => {
  it('requires 20 correct attempts, not the daily goal, and caps the counter', () => {
    let library = start();
    library.goal = 1;
    expect(getCardStatus(library.progressByCardId.a)).toBe('new');
    for (let attempt = 1; attempt <= 21; attempt++) {
      library = { ...library, session: startSession([cards[0]], 'deck') };
      library = recordResult(library, 'a', checkAnswer('a', 'A'), today);
      expect(library.progressByCardId.a.correctCount).toBe(Math.min(attempt, 20));
      expect(getCardStatus(library.progressByCardId.a)).toBe(attempt < 20 ? 'learned' : 'known');
      expect(library.session?.outcome).toBe('correct');
      library = advanceCard(library, 'a');
    }
    expect(library.studiedByDate[today]).toEqual(['a']);
    expect(countProgress(cards, library.progressByCardId)).toEqual({ knownCount: 1, learnedCount: 0 });
  });

  it('keeps missed cards for review without credit, and clears the flag on a correct retry', () => {
    let library = start();
    library.progressByCardId.b = { correctCount: 5 };
    library = advanceCard(recordResult(library, 'a', 'correct', today), 'a');
    const skipped = recordResult(library, 'b', 'skipped', today);
    expect(skipped.session?.outcome).toBe('skipped');
    expect(skipped.progressByCardId.b.correctCount).toBe(5);
    expect(skipped.studiedByDate[today]).toEqual(['a']);
    expect(recordResult(structuredClone(skipped), 'b', 'correct', today)).toEqual(skipped);
    library = advanceCard(skipped, 'b');
    library = advanceCard(recordResult(library, 'c', 'correct', today), 'c');
    const missed = selectReviewCards(cards, library.progressByCardId);
    expect(missed).toEqual([cards[1]]);
    expect(getSessionResults(cards, library.progressByCardId)).toEqual({
      correctCount: 2, learnedCount: 2, knownCount: 0, skippedCards: [cards[1]],
    });
    library.session = startSession(missed, 'review', 'one');
    library = recordResult(library, 'b', 'correct', today);
    expect(library.progressByCardId.b.correctCount).toBe(6);
    expect(selectReviewCards(cards, library.progressByCardId)).toEqual([]);
    expect(countProgress(cards, library.progressByCardId)).toEqual({ knownCount: 0, learnedCount: 3 });
    expect(library.studiedByDate[today]).toEqual(['a', 'c', 'b']);
  });

  it('keeps a mastered card mastered when skipped, and tracks review separately', () => {
    const library = start();
    library.progressByCardId.a = { correctCount: 20 };
    const next = recordResult(library, 'a', 'skipped');
    expect(getCardStatus(next.progressByCardId.a)).toBe('known');
    expect(getSessionResults([cards[0]], next.progressByCardId).correctCount).toBe(0);
    expect(selectReviewCards(cards, next.progressByCardId)).toEqual([cards[0]]);
  });

  it('ignores empty, incorrect, stale and duplicate actions, including Next before an outcome', () => {
    const empty = createLibrary();
    expect(recordResult(empty, 'a', 'correct')).toBe(empty);
    const library = start();
    expect(recordResult(library, 'b', 'skipped')).toBe(library);
    expect(recordResult(library, 'a', checkAnswer('a', ' '))).toBe(library);
    expect(recordResult(library, 'a', checkAnswer('a', 'b'))).toBe(library);
    expect(advanceCard(library, 'a')).toBe(library);
    const answered = recordResult(library, 'a', 'correct');
    expect(recordResult(answered, 'a', 'correct')).toBe(answered);
    expect(recordResult(answered, 'a', 'skipped')).toBe(answered);
    const next = advanceCard(answered, 'a');
    expect(next.session?.currentCardIndex).toBe(1);
    expect(next.session?.outcome).toBeUndefined();
    expect(advanceCard(next, 'a')).toBe(next);
    expect(recordResult(next, 'a', 'correct')).toBe(next);
    expect(library.progressByCardId).toEqual({});
  });

  it('keeps the graded prefix and revealed card fixed when shuffling', () => {
    const session = { ...startSession(cards, 'daily'), currentCardIndex: 1 };
    const shuffled = shuffleRemaining(session);
    expect(shuffled.cardIds[0]).toBe('a');
    expect(shuffled.cardIds.slice(1).sort()).toEqual(['b', 'c']);
    expect(session.cardIds).toEqual(['a', 'b', 'c']);
    const revealed = { ...session, outcome: 'skipped' as const };
    expect(shuffleRemaining(revealed)).toEqual(revealed);
  });

  it('chooses review, new, learned, then known cards within the remaining daily goal', () => {
    const library = start();
    const learned = { ...cards[0], id: 'd' };
    library.progressByCardId = { a: { correctCount: 20 }, c: { correctCount: 0, shouldReview: true },
      d: { correctCount: 1 } };
    library.goal = 4;
    expect(selectDailyCards([...cards, learned], library, today)).toEqual([cards[2], cards[1], learned, cards[0]]);
    library.goal = 3;
    library.studiedByDate[today] = ['c', 'outside'];
    expect(selectDailyCards(cards, library, today)).toEqual([cards[1]]);
    library.studiedByDate[today] = ['a', 'b', 'c'];
    expect(selectDailyCards(cards, library, today)).toHaveLength(3);
  });

  it('counts device-local consecutive dates across a year boundary, including yesterday', () => {
    const dates = { '2025-12-30': ['a'], '2025-12-31': ['b'] };
    expect(getDateKey(new Date(2026, 0, 1, 0, 1))).toBe(today);
    expect(getStreak(dates, new Date(2026, 0, 1))).toBe(2);
    expect(getStreak(dates, new Date(2026, 0, 2))).toBe(0);
    expect(getStreak({ ...dates, [today]: ['c'] }, new Date(2026, 0, 1))).toBe(3);
  });
});
