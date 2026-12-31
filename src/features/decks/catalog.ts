import type { Deck, Photo } from '../../shared/model';

const files = import.meta.glob('../../../data/*.tsv', {
  eager: true, query: '?raw', import: 'default',
}) as Record<string, string>;

// The catalogue uses one record per line, with no embedded tabs or newlines.
export function parseTsv(raw: string): Record<string, string>[] {
  const lines = raw.replace(/^\uFEFF/, '').split(/\r?\n/).filter(line => line.trim());
  const decode = (cell: string) => cell.startsWith('"') && cell.endsWith('"')
    ? cell.slice(1, -1).replaceAll('""', '"') : cell;
  const columns = lines.shift()?.split('\t').map(decode) ?? [];
  return lines.map(line => {
    const fields = line.split('\t').map(decode);
    return Object.fromEntries(columns.map((column, index) => [column, fields[index] ?? '']));
  });
}

function getRows(file: string) {
  return parseTsv(files[`../../../data/${file}`] ?? '');
}

function getLink(url: string) {
  return /^https?:\/\//i.test(url) ? url : undefined;
}

function readPhoto(imageId: string, row: Record<string, string>): Photo {
  return {
    id: imageId, url: import.meta.env.BASE_URL + row.file,
    descriptions: { vi: row.alt_vi, en: row.alt_en },
    source: getLink(row.source), author: row.author, license: row.license,
    licenseUrl: getLink(row.license_url), changes: row.changes,
  };
}

export const coversByTopicId = new Map(getRows('covers.tsv').map(row => [
  row.topic_id, readPhoto(`cover-${row.topic_id}`, row),
]));

export const catalog: Deck[] = getRows('topics.tsv').map(topic => ({
  id: topic.id,
  name: topic.name_vi,
  names: Object.fromEntries(Object.entries(topic)
    .filter(([key]) => key.startsWith('name_'))
    .map(([key, value]) => [key.slice(5), value])),
  cover: coversByTopicId.get(topic.id)?.url,
  cards: getRows(topic.file).map(row => ({
    id: row.id, word: row.word, ipa: row.ipa, meaningVi: row.meaning_vi,
    partOfSpeech: row.part_of_speech, imageId: row.image_id,
    example: row.example, translation: row.translation,
    audioId: audioKey(row.word),
  })),
}));

// Normalize a card's English text into the key used by data/audio.tsv: the first
// spelling before any '/', lowercased, spaces to hyphens, apostrophes dropped.
export function audioKey(word: string) {
  return word.split('/')[0].trim().toLowerCase().replace(/['’]/g, '').replace(/\s+/g, '-');
}

// word_key -> bundled clip path. Empty until audio.tsv has rows.
const audioFiles = new Map(getRows('audio.tsv').map(row => [row.word_key, row.file]));
export const audioByKey = new Map([...audioFiles].map(([key, file]) => [key, import.meta.env.BASE_URL + file]));

export const photos = getRows('images.tsv').map(row => readPhoto(row.image_id, row));
