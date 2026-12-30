import { readSound, saveSound, SOUND_STORAGE_KEY } from './sound';

function createStorage(entries: Record<string, string> = {}) {
  const values = new Map(Object.entries(entries));
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
}

afterEach(() => vi.unstubAllGlobals());

describe('sound storage', () => {
  it('defaults to on when nothing is stored', () => {
    vi.stubGlobal('localStorage', createStorage());
    expect(readSound()).toBe('on');
  });

  it('reads a stored off setting', () => {
    vi.stubGlobal('localStorage', createStorage({ [SOUND_STORAGE_KEY]: 'off' }));
    expect(readSound()).toBe('off');
  });

  it('ignores unknown stored values', () => {
    vi.stubGlobal('localStorage', createStorage({ [SOUND_STORAGE_KEY]: 'loud' }));
    expect(readSound()).toBe('on');
  });

  it('falls back to on when storage is blocked', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
    });
    expect(readSound()).toBe('on');
    expect(() => saveSound('off')).not.toThrow();
  });

  it('saves the chosen setting under the project key', () => {
    const storage = createStorage();
    vi.stubGlobal('localStorage', storage);
    saveSound('off');
    expect(storage.values.get('fliply.sound')).toBe('off');
    expect(readSound()).toBe('off');
    saveSound('on');
    expect(storage.values.get('fliply.sound')).toBe('on');
  });
});
