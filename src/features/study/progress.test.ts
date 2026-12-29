import { createLibrary, type Card, type Library } from '../../shared/model';
import { countGrades, getDateKey, getStreak, gradeCard, selectDailyCards, selectReviewCards,
  shuffleRemaining, startSession } from './progress';

const cards: Card[] = ['a', 'b', 'c'].map(id => ({
  id, word: id, meaningVi: id, imageId: id, partOfSpeech: 'n',
}));
const today = '2026-01-01';

function start(): Library {
  return { ...createLibrary(), session: startSession(cards, 'deck', 'one') };
}

describe('study sessions', () => {
  it('reviews just the missed card and replaces its grade, counting it only once today', () => {
    let library = start();
    library = gradeCard(library, 'a', 'known', today);
    library = gradeCard(library, 'b', 'review', today);
    library = gradeCard(library, 'c', 'known', today);
    expect(countGrades(cards, library.progressByCardId)).toEqual({ knownCount: 2, reviewCount: 1, newCount: 0 });
    const missed = selectReviewCards(cards, library.progressByCardId);
    expect(missed).toEqual([cards[1]]);
    library.session = startSession(missed, 'review', 'one');
    library = gradeCard(library, 'b', 'known', today);
    expect(selectReviewCards(cards, library.progressByCardId)).toEqual([]);
    expect(countGrades(cards, library.progressByCardId)).toEqual({ knownCount: 3, reviewCount: 0, newCount: 0 });
    expect(library.studiedByDate[today]).toEqual(['a', 'b', 'c']);
  });

  it('ignores duplicates, out-of-order grades and grades outside a session', () => {
    const empty = createLibrary();
    expect(gradeCard(empty, 'a', 'known')).toBe(empty);
    const library = start();
    expect(gradeCard(library, 'b', 'known')).toBe(library);
    const next = gradeCard(library, 'a', 'review');
    expect(gradeCard(next, 'a', 'known')).toBe(next);
    expect(library.progressByCardId).toEqual({});
  });

  it('only shuffles the ungraded suffix and preserves the original session', () => {
    const session = { ...startSession(cards, 'daily'), currentCardIndex: 1 };
    const shuffled = shuffleRemaining(session);
    expect(shuffled.cardIds[0]).toBe('a');
    expect(shuffled.cardIds.slice(1).sort()).toEqual(['b', 'c']);
    expect(session.cardIds).toEqual(['a', 'b', 'c']);
  });

  it('chooses missed, then new, then mastered cards within the remaining daily goal', () => {
    const library = start();
    library.progressByCardId = { a: 'known', c: 'review' };
    library.goal = 3;
    expect(selectDailyCards(cards, library, today)).toEqual([cards[2], cards[1], cards[0]]);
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
