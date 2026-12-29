function normalizeAnswer(text: string) {
  return text.normalize('NFC').toLowerCase().replace(/['’]/gu, '')
    .replace(/[-‐‑\s]+/gu, ' ').trim();
}

export function checkAnswer(word: string, answer: string) {
  const guess = normalizeAnswer(answer);
  if (!guess) return 'empty';
  return word.split('/').some(option => normalizeAnswer(option) === guess) ? 'correct' : 'incorrect';
}
