import { checkAnswer } from './answer';

// Speech engines add sentence punctuation that typed answers never include.
// Hyphens and apostrophes stay because checkAnswer already normalizes them.
const SENTENCE_PUNCTUATION = /[.,!?;:"“”«»‘`…。、，！？；：]+/gu;
const EXTRA_SPACE = /\s+/gu;

export function cleanSpeechTranscript(transcript: string) {
  return transcript.replace(SENTENCE_PUNCTUATION, ' ').replace(EXTRA_SPACE, ' ').trim();
}

export function checkSpeechAnswer(word: string, alternatives: readonly string[]) {
  let result: ReturnType<typeof checkAnswer> = 'empty';
  for (const alternative of alternatives) {
    const attempt = checkAnswer(word, cleanSpeechTranscript(alternative));
    if (attempt === 'correct') return 'correct';
    if (attempt === 'incorrect') result = 'incorrect';
  }
  return result;
}
