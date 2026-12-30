export interface Card {
  id: string;
  word: string;
  meaningVi: string;
  partOfSpeech: string;
  imageId: string;
  ipa?: string;
  example?: string;
  translation?: string;
  // Key into data/audio.tsv; when a bundled clip exists it is played instead of TTS.
  audioId?: string;
}

export interface Deck {
  id: string;
  name: string;
  names?: Record<string, string>;
  cover?: string;
  cards: Card[];
}

export interface Photo {
  id: string;
  url: string;
  descriptions: Record<string, string>;
  source?: string;
  author?: string;
  license?: string;
  licenseUrl?: string;
  changes?: string;
}

export interface CardProgress {
  correctCount: number;
  shouldReview?: boolean;
  hasSelfRating?: boolean;
}

export type Progress = Record<string, CardProgress>;

export interface StudySession {
  deckId?: string;
  mode: 'daily' | 'deck' | 'review';
  cardIds: string[];
  currentCardIndex: number;
  outcome?: 'correct' | 'skipped';
}

// Personal edits are overlaid on the bundled decks. Unedited TSV rows stay up to date.
export interface Library {
  customDecks: Deck[];
  customNames: Record<string, string>;
  removedDeckIds: string[];
  removedCardIds: string[];
  changesByCardId: Record<string, { deckId: string; card: Card }>;
  progressByCardId: Progress;
  starredCardIds: string[];
  studiedByDate: Record<string, string[]>;
  goal: number;
  session?: StudySession;
}

export function getDeckName(deck: Deck, locale: string) {
  return deck.names?.[locale] || deck.name;
}

export function createLibrary(): Library {
  return {
    customDecks: [], customNames: {}, removedDeckIds: [], removedCardIds: [],
    changesByCardId: {}, progressByCardId: {}, starredCardIds: [], studiedByDate: {}, goal: 20,
  };
}
