// Pure helpers for English pronunciation playback. Kept free of React so the
// voice-selection rules can be unit-tested.

// Prefer a clear US or GB voice; fall back to any English voice, then the default.
const PREFERRED_LANGS = ['en-US', 'en-GB', 'en'];

export interface SpeechVoiceLike {
  lang: string;
  name: string;
  localService?: boolean;
}

export interface SpeechSynthesisLike {
  getVoices: () => SpeechVoiceLike[];
  // Browsers require a real SpeechSynthesisUtterance instance; a plain object is ignored.
  speak: (utterance: SpeechSynthesisUtterance) => void;
  cancel: () => void;
  // Chrome can leave the queue paused; callers resume it after speaking.
  resume?: () => void;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
    && typeof window.speechSynthesis?.speak === 'function';
}

export function getSpeechSynthesis(): SpeechSynthesisLike | undefined {
  if (!isSpeechSynthesisSupported()) return undefined;
  return window.speechSynthesis as unknown as SpeechSynthesisLike;
}

// Pick the best English voice for the given word. `getVoices` may return an empty
// list until voices load, so callers should re-run this once `voiceschanged` fires.
export function selectEnglishVoice(
  voices: readonly SpeechVoiceLike[],
  preferredLangs: readonly string[] = PREFERRED_LANGS,
): SpeechVoiceLike | undefined {
  const english = voices.filter(voice => voice.lang.toLowerCase().startsWith('en'));
  if (!english.length) return undefined;
  for (const lang of preferredLangs) {
    const exact = english.find(voice => voice.lang.toLowerCase() === lang.toLowerCase());
    if (exact) return exact;
  }
  const regional = english.find(voice => voice.lang.toLowerCase().startsWith('en-'));
  return regional ?? english[0];
}

// A slightly slower rate keeps single words clear for learners.
export const PRONUNCIATION_RATE = 0.9;
