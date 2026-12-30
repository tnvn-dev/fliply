// Short UI chimes for study feedback. Clips are bundled in public/sounds so
// playback stays local, tiny, and never blocks the answer flow.

import { readSound } from '../../app/sound';

export type FeedbackKind = 'correct' | 'incorrect' | 'complete';

const FILES: Record<FeedbackKind, string> = {
  correct: 'sounds/correct.wav',
  incorrect: 'sounds/incorrect.wav',
  complete: 'sounds/complete.wav',
};

const VOLUME = 0.5;
let current: HTMLAudioElement | undefined;

export function playFeedback(kind: FeedbackKind) {
  if (readSound() === 'off') return;
  try {
    const audio = new Audio(`${import.meta.env.BASE_URL}${FILES[kind]}`);
    audio.volume = VOLUME;
    current?.pause();
    current = audio;
    const done = () => { if (current === audio) current = undefined; };
    audio.onended = done;
    audio.onerror = done;
    void audio.play().catch(done);
  } catch {
    // Audio must never break a study action; failures are silent.
  }
}
