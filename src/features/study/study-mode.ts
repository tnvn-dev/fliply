export type StudyMode = 'type' | 'speak';

export const DEFAULT_STUDY_MODE: StudyMode = 'type';
export const STUDY_MODE_STORAGE_KEY = 'fliply.studyMode';

function isStudyMode(value: unknown): value is StudyMode {
  return value === 'type' || value === 'speak';
}

export function readStudyMode(): StudyMode {
  try {
    const stored = localStorage.getItem(STUDY_MODE_STORAGE_KEY);
    if (isStudyMode(stored)) return stored;
  } catch { /* Storage can be blocked; typing still works in memory. */ }
  return DEFAULT_STUDY_MODE;
}

export function saveStudyMode(studyMode: StudyMode) {
  try {
    localStorage.setItem(STUDY_MODE_STORAGE_KEY, studyMode);
  } catch { /* Keep the in-memory choice when storage is unavailable. */ }
}
