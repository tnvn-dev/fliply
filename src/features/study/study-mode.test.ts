import {
  DEFAULT_STUDY_MODE, readStudyMode, saveStudyMode, STUDY_MODE_STORAGE_KEY,
} from './study-mode';

function createStorage(entries: Record<string, string> = {}) {
  const values = new Map(Object.entries(entries));
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
}

afterEach(() => vi.unstubAllGlobals());

describe('study mode storage', () => {
  it('defaults to typing when nothing is stored', () => {
    vi.stubGlobal('localStorage', createStorage());
    expect(DEFAULT_STUDY_MODE).toBe('type');
    expect(readStudyMode()).toBe('type');
  });

  it('reads a stored speaking mode', () => {
    vi.stubGlobal('localStorage', createStorage({ [STUDY_MODE_STORAGE_KEY]: 'speak' }));
    expect(readStudyMode()).toBe('speak');
  });

  it('ignores unknown stored values', () => {
    vi.stubGlobal('localStorage', createStorage({ [STUDY_MODE_STORAGE_KEY]: 'listen' }));
    expect(readStudyMode()).toBe('type');
  });

  it('falls back to typing when storage is blocked', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
    });
    expect(readStudyMode()).toBe('type');
    expect(() => saveStudyMode('speak')).not.toThrow();
  });

  it('saves the chosen mode under the project key', () => {
    const storage = createStorage();
    vi.stubGlobal('localStorage', storage);
    saveStudyMode('speak');
    expect(storage.values.get('fliply.studyMode')).toBe('speak');
    expect(readStudyMode()).toBe('speak');
    saveStudyMode('type');
    expect(storage.values.get('fliply.studyMode')).toBe('type');
  });
});
