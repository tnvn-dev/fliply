import type { Card, Deck, Library } from '../../shared/model';

export function getDecks(catalog: Deck[], library: Library): Deck[] {
  const { customDecks, customNames, removedDeckIds, removedCardIds, changesByCardId } = library;
  const removed = new Set(removedCardIds);
  return [...catalog, ...customDecks].filter(deck => !removedDeckIds.includes(deck.id)).map(deck => {
    const existing = new Set(deck.cards.map(card => card.id));
    const additions = Object.values(changesByCardId)
      .filter(item => item.deckId === deck.id && !existing.has(item.card.id))
      .map(item => item.card);
    const cards = deck.cards.filter(card => !removed.has(card.id))
      .map(card => changesByCardId[card.id]?.card ?? card);
    return { ...deck, cards: [...cards, ...additions],
      ...(customNames[deck.id] ? { name: customNames[deck.id], names: undefined } : {}),
    };
  });
}

export function saveDeck(library: Library, deckId: string, name: string, isNew: boolean): Library {
  return isNew
    ? { ...library, customDecks: [...library.customDecks, { id: deckId, name, cards: [] }] }
    : { ...library, customNames: { ...library.customNames, [deckId]: name } };
}

export function saveCard(library: Library, deckId: string, card: Card): Library {
  return { ...library, changesByCardId: { ...library.changesByCardId, [card.id]: { card, deckId } } };
}

export function removeItems(library: Library, deck: Deck, card?: Card): Library {
  const removed = new Set((card ? [card] : deck.cards).map(item => item.id));
  const next = { ...library, customNames: { ...library.customNames },
    progressByCardId: { ...library.progressByCardId }, changesByCardId: { ...library.changesByCardId },
    removedCardIds: [...library.removedCardIds, ...removed],
    starredCardIds: library.starredCardIds.filter(id => !removed.has(id)),
  };
  for (const id of removed) {
    delete next.progressByCardId[id];
    delete next.changesByCardId[id];
  }
  if (!card) {
    delete next.customNames[deck.id];
    next.removedDeckIds = [...library.removedDeckIds, deck.id];
    next.customDecks = library.customDecks.filter(item => item.id !== deck.id);
  }
  return restoreSession(next, id => !removed.has(id));
}

export function restoreSession(library: Library, hasCard: (id: string) => boolean): Library {
  const { session } = library;
  if (!session) return library;
  const cardIds = session.cardIds.filter(hasCard);
  const currentCardIndex = session.cardIds.slice(0, session.currentCardIndex).filter(hasCard).length;
  const currentCardId = session.cardIds[session.currentCardIndex];
  const outcome = cardIds[currentCardIndex] === currentCardId ? session.outcome : undefined;
  return { ...library, session: cardIds.length ? { ...session, cardIds, currentCardIndex, outcome } : undefined };
}

export function toggleStar(library: Library, cardId: string): Library {
  const starred = library.starredCardIds;
  const starredCardIds = starred.includes(cardId) ? starred.filter(id => id !== cardId) : [...starred, cardId];
  return { ...library, starredCardIds };
}
