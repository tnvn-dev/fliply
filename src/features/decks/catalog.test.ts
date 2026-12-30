import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { audioKey, catalog, parseTsv, photos } from './catalog';

it('preserves TSV quoting, accents and punctuation across BOM and CRLF input', () => {
  expect(parseTsv('\uFEFFword\tmeaning_vi\r\n"a ""quote"""\t"chữ, lời"\r\n'))
    .toEqual([{ word: 'a "quote"', meaning_vi: 'chữ, lời' }]);
});

it('loads all topics and unique stable cards without merging words that have different senses', () => {
  const topics = parseTsv(readFileSync('data/topics.tsv', 'utf8'));
  expect(catalog.map(deck => deck.id)).toEqual(topics.map(row => row.id));
  expect(new Set(catalog.map(deck => deck.id)).size).toBe(topics.length);
  const cards = catalog.flatMap(deck => deck.cards);
  expect(cards.length).toBeGreaterThanOrEqual(155);
  expect(new Set(cards.map(card => card.id)).size).toBe(cards.length);
  for (const deck of catalog) {
    expect(deck.names?.vi).toBeTruthy();
    expect(deck.names?.en).toBeTruthy();
  }
  for (const card of cards) expect([card.id, card.word, card.meaningVi].every(value => value.trim())).toBe(true);
  expect(cards.filter(card => card.word === 'love').map(card => card.partOfSpeech).sort()).toEqual(['n', 'v']);
});

it('resolves the correct local asset, bilingual alt text and source metadata for every card', () => {
  const byId = new Map(photos.map(photo => [photo.id, photo]));
  expect(byId.size).toBe(photos.length);
  for (const card of catalog.flatMap(deck => deck.cards)) {
    expect(byId.has(card.imageId), card.id).toBe(true);
  }
  for (const photo of photos) {
    const path = photo.url.replace(/^\.?\//, '');
    expect(path).toMatch(/^images\/[\w.-]+\.webp$/i);
    expect(existsSync(resolve('public', path)), path).toBe(true);
    expect([photo.descriptions.vi, photo.descriptions.en, photo.source, photo.author,
      photo.license, photo.licenseUrl, photo.changes].every(field => field?.trim()), photo.id).toBe(true);
  }
});

it('has a non-empty IPA hint for every bundled card, including alternate pronunciations', () => {
  for (const card of catalog.flatMap(deck => deck.cards)) {
    expect(card.ipa, card.id).toMatch(/^\/[^/]+\/(?:, \/[^/]+\/)*$/u);
  }
});

describe('audioKey', () => {
  it('lowercases and hyphenates the first spelling before any slash', () => {
    expect(audioKey('Air Conditioner')).toBe('air-conditioner');
    expect(audioKey('fridge/refrigerator')).toBe('fridge');
    expect(audioKey('TV/television')).toBe('tv');
  });

  it('drops apostrophes and collapses whitespace', () => {
    expect(audioKey("father's watch")).toBe('fathers-watch');
    expect(audioKey('  gas   stove  ')).toBe('gas-stove');
    expect(audioKey('mother-in-law')).toBe('mother-in-law');
  });

  it('gives every bundled card a stable audioId matching the normalized word', () => {
    for (const card of catalog.flatMap(deck => deck.cards)) {
      expect(card.audioId, card.id).toBe(audioKey(card.word));
    }
  });
});
