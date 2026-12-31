import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import en from '../../locales/en.json';
import vi from '../../locales/vi.json';
import { audioKey, catalog, coversByTopicId, parseTsv, photos } from './catalog';

it('preserves TSV quoting, accents and punctuation across BOM and CRLF input', () => {
  expect(parseTsv('\uFEFFword\tmeaning_vi\r\n"a ""quote"""\t"chữ, lời"\r\n'))
    .toEqual([{ word: 'a "quote"', meaning_vi: 'chữ, lời' }]);
});

it('loads all topics and unique stable cards without merging words that have different senses', () => {
  const topics = parseTsv(readFileSync('data/topics.tsv', 'utf8'));
  expect(catalog.map(deck => deck.id)).toEqual(topics.map(row => row.id));
  expect(new Set(catalog.map(deck => deck.id)).size).toBe(topics.length);
  const cards = catalog.flatMap(deck => deck.cards);
  expect(cards.length).toBeGreaterThanOrEqual(1342);
  expect(new Set(cards.map(card => card.id)).size).toBe(cards.length);
  for (const deck of catalog) {
    expect(deck.cards.length, deck.id).toBeGreaterThan(0);
    expect(deck.names?.vi).toBeTruthy();
    expect(deck.names?.en).toBeTruthy();
  }
  for (const card of cards) expect([card.id, card.word, card.meaningVi].every(value => value.trim())).toBe(true);
  expect(cards.filter(card => card.word === 'love').map(card => card.partOfSpeech).sort()).toEqual(['n', 'v']);
});

it('keeps spelling variants adjacent and separates phrases with different meanings', () => {
  const shopping = catalog.find(deck => deck.id === 'shopping-and-services')!.cards;
  const checkIndex = shopping.findIndex(card => card.word === 'check');
  const check = shopping[checkIndex];
  expect(shopping[checkIndex + 1]).toMatchObject({ word: 'cheque', meaningVi: check.meaningVi, imageId: check.imageId });
  expect(shopping.filter(card => card.word === 'cost').map(card => card.partOfSpeech)).toEqual(['n', 'v']);
  const health = catalog.find(deck => deck.id === 'health-medicine-and-exercise')!.cards;
  expect(health.filter(card => card.word.startsWith('get ')).map(card => [card.word, card.meaningVi]))
    .toEqual([['get better', 'khỏe lên'], ['get worse', 'yếu đi']]);
  const coach = (id: string) => catalog.find(deck => deck.id === id)!.cards.find(card => card.word === 'coach')!;
  expect(coach('sport').imageId).not.toBe(coach('transport').imageId);
});

it('has a translated label for every part of speech used in the catalogue', () => {
  const codes = new Set(catalog.flatMap(deck => deck.cards.map(card => card.partOfSpeech)));
  for (const code of codes) {
    expect(vi.pos).toHaveProperty(code);
    expect(en.pos).toHaveProperty(code);
  }
});

it('maps every bundled topic to exactly one local cover, independently of vocabulary photos', () => {
  const rows = parseTsv(readFileSync('data/covers.tsv', 'utf8'));
  expect(rows).toHaveLength(catalog.length);
  expect(coversByTopicId.size).toBe(rows.length);
  const files = readdirSync('public/covers').map(file => `covers/${file}`);
  expect(files.sort()).toEqual(rows.map(row => row.file).sort());
  const urls = files.map(file => import.meta.env.BASE_URL + file);
  for (const deck of catalog) {
    const cover = coversByTopicId.get(deck.id)!;
    expect(cover, deck.id).toBeDefined();
    expect(deck.cover).toBe(cover.url);
    expect(urls).toContain(deck.cover);
  }
});

it('resolves the correct local asset for every card', () => {
  const photoIds = new Set(photos.map(photo => photo.id));
  const usedImageIds = new Set(catalog.flatMap(deck => deck.cards.map(card => card.imageId)));
  expect(photoIds.size).toBe(photos.length);
  expect(photoIds).toEqual(usedImageIds);
  for (const photo of photos) {
    expect(photo.id).toMatch(/^[a-z0-9-]+$/);
    expect(photo.url).toBe(`${import.meta.env.BASE_URL}images/${photo.id}.webp`);
  }
});

const allPhotos = [...photos, ...coversByTopicId.values()];

it('provides bilingual descriptions and distinct, credited sources for photos and covers', () => {
  expect(new Set(allPhotos.map(photo => photo.source)).size).toBe(allPhotos.length);
  for (const photo of allPhotos) {
    expect(photo.source, photo.id).toMatch(/^https:\/\/\S+$/);
    expect(photo.licenseUrl, photo.id).toMatch(/^https:\/\/\S+$/);
    expect(photo.descriptions.vi, photo.id).not.toBe(photo.descriptions.en);
    expect([photo.descriptions.vi, photo.descriptions.en, photo.author, photo.license, photo.changes]
      .every(field => field?.trim()), photo.id).toBe(true);
  }
});

it('ships one distinct WebP file per photo, with no missing or unused files', () => {
  const filenames = photos.map(photo => `${photo.id}.webp`);
  expect(readdirSync('public/images').sort()).toEqual(filenames.sort());
  const hashes = new Set<string>();
  for (const photo of allPhotos) {
    const filename = photo.url.slice(import.meta.env.BASE_URL.length);
    expect(filename).toMatch(/^(images|covers)\/[a-z0-9-]+\.webp$/);
    const bytes = readFileSync(resolve('public', filename));
    expect(bytes.toString('ascii', 0, 4), filename).toBe('RIFF');
    expect(bytes.toString('ascii', 8, 12), filename).toBe('WEBP');
    const hash = createHash('sha256').update(bytes).digest('hex');
    expect(hashes.has(hash), filename).toBe(false);
    hashes.add(hash);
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
