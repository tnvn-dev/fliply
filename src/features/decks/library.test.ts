import { createLibrary, getDeckName, type Card, type Deck } from '../../shared/model';
import { getDecks, removeItems, restoreSession, saveCard, saveDeck, toggleStar } from './library';
import { getPersonalPhotoIds, restoreLibrary } from './storage';
import { startSession } from '../study/progress';

const cards: Card[] = ['a', 'b', 'c'].map(id => ({ id, word: id, meaningVi: id, partOfSpeech: 'n', imageId: id }));
const deck: Deck = { id: 'original', name: 'Tên', names: { en: 'Name' }, cards };

it('overlays changes by ID without mutating the bundled deck or changing edited names by locale', () => {
  let library = saveDeck(createLibrary(), deck.id, 'Custom name', false);
  library = saveCard(library, deck.id, { ...cards[0], word: 'edited' });
  library = saveCard(library, deck.id, { ...cards[1], id: 'd' });
  const [edited] = getDecks([{ ...deck, cards: [...cards].reverse() }], library);
  expect(edited.cards.map(card => card.word)).toEqual(['c', 'b', 'edited', 'b']);
  expect(getDeckName(edited, 'en')).toBe('Custom name');
  expect(getDeckName(deck, 'en')).toBe('Name');
  expect(deck.cards[0].word).toBe('a');
});

it('keeps shared personal photos referenced until the final card goes away', () => {
  let library = saveDeck(createLibrary(), 'mine', 'Mine', true);
  for (const card of cards.slice(0, 2)) {
    library = saveCard(library, 'mine', { ...card, imageId: 'photo-shared' });
  }
  const [mine] = getDecks([], library);
  library = removeItems(library, mine, mine.cards[0]);
  expect(getPersonalPhotoIds(library)).toEqual(new Set(['photo-shared']));
  library = removeItems(library, getDecks([], library)[0]);
  expect(getPersonalPhotoIds(library).size).toBe(0);
  expect(getDecks([], library)).toEqual([]);
});

it('repairs the cursor on deletion and clears removed grades and bookmarks', () => {
  const library = toggleStar(createLibrary(), 'a');
  library.session = { ...startSession(cards, 'deck', deck.id), currentCardIndex: 1 };
  library.progressByCardId.a = { correctCount: 0, shouldReview: true };
  const next = removeItems(library, deck, cards[0]);
  expect(next.session?.currentCardIndex).toBe(0);
  expect(next.session?.cardIds).toEqual(['b', 'c']);
  expect(next.starredCardIds).toEqual([]);
  expect(next.progressByCardId).toEqual({});
  expect(restoreSession(next, id => id !== 'b').session?.cardIds).toEqual(['c']);
  const removed = removeItems(next, getDecks([deck], next)[0]);
  expect(removed.session).toBeUndefined();
  expect(getDecks([deck], removed)).toEqual([]);
});

it('does not reveal the next answer when removing a flipped card', () => {
  const library = createLibrary();
  library.session = { ...startSession(cards, 'deck'), outcome: 'skipped' };
  const next = removeItems(library, deck, cards[0]);
  expect(next.session?.outcome).toBeUndefined();
  expect(next.session?.cardIds).toEqual(['b', 'c']);
});

it('migrates self-ratings without inventing typed answers or changing new progress and sessions', () => {
  const saved = { ...createLibrary(), starredCardIds: ['a'],
    session: { ...startSession(cards, 'daily'), currentCardIndex: 2 },
    progressByCardId: { a: 'known' as const, b: 'review' as const, c: { correctCount: 13 } } };
  const restored = restoreLibrary(saved);
  expect(restored.progressByCardId).toEqual({ a: { correctCount: 0, hasSelfRating: true },
    b: { correctCount: 0, shouldReview: true }, c: { correctCount: 13 } });
  expect(restored.session).toEqual(saved.session);
  expect(restored.starredCardIds).toEqual(['a']);
  expect(restoreLibrary(restored)).toEqual(restored);
  expect(saved.progressByCardId.a).toBe('known');
});
