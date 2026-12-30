// Whether study feedback chimes play. Stored like the theme so the choice
// survives reloads; anything unreadable or missing means sound is on.

export type SoundSetting = 'on' | 'off';

export const SOUND_STORAGE_KEY = 'fliply.sound';

function isSoundSetting(value: unknown): value is SoundSetting {
  return value === 'on' || value === 'off';
}

export function readSound(): SoundSetting {
  try {
    const stored = localStorage.getItem(SOUND_STORAGE_KEY);
    if (isSoundSetting(stored)) return stored;
  } catch { /* Storage can be blocked; sound still works. */ }
  return 'on';
}

export function saveSound(sound: SoundSetting) {
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, sound);
  } catch { /* Keep the in-memory choice when storage is unavailable. */ }
}
