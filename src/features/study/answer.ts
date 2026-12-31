function normalizeAnswer(text: string) {
  return text.normalize('NFC').toLowerCase().replace(/['’]/gu, '')
    .replace(/[-‐‑\s]+/gu, ' ').trim();
}

export function checkAnswer(word: string, answer: string) {
  const guess = normalizeAnswer(answer);
  if (!guess) return 'empty';
  // Speech engines can return “A M” or “AM” for a.m. Keep the verb “am” distinct.
  const timeGuess = guess.replace(/^([ap])\.? ?m\.?$/u, '$1.m.');
  const matches = word.split('/').some(option => {
    const expected = normalizeAnswer(option);
    return expected === guess || expected === timeGuess;
  });
  return matches ? 'correct' : 'incorrect';
}
