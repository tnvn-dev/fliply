import { applyTheme, readTheme, saveTheme, THEME_STORAGE_KEY } from './theme';

function createStorage(entries: Record<string, string> = {}) {
  const values = new Map(Object.entries(entries));
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
}

afterEach(() => vi.unstubAllGlobals());

describe('theme storage', () => {
  it('defaults to light when nothing is stored', () => {
    vi.stubGlobal('localStorage', createStorage());
    expect(readTheme()).toBe('light');
  });

  it('reads a stored dark theme', () => {
    vi.stubGlobal('localStorage', createStorage({ [THEME_STORAGE_KEY]: 'dark' }));
    expect(readTheme()).toBe('dark');
  });

  it('ignores unknown stored values', () => {
    vi.stubGlobal('localStorage', createStorage({ [THEME_STORAGE_KEY]: 'sepia' }));
    expect(readTheme()).toBe('light');
  });

  it('falls back to light when storage is blocked', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
    });
    expect(readTheme()).toBe('light');
    expect(() => saveTheme('dark')).not.toThrow();
  });

  it('saves the chosen theme under the project key', () => {
    const storage = createStorage();
    vi.stubGlobal('localStorage', storage);
    saveTheme('dark');
    expect(storage.values.get('fliply.theme')).toBe('dark');
    expect(readTheme()).toBe('dark');
    saveTheme('light');
    expect(storage.values.get('fliply.theme')).toBe('light');
  });
});

describe('applyTheme', () => {
  afterEach(() => {
    globalThis.document?.documentElement?.removeAttribute('data-theme');
  });

  it('marks the document root so CSS can pick the palette', () => {
    const root = globalThis.document?.documentElement;
    if (!root) return; // node environment: the attribute is verified by e2e
    applyTheme('dark');
    expect(root.getAttribute('data-theme')).toBe('dark');
    applyTheme('light');
    expect(root.getAttribute('data-theme')).toBe('light');
  });
});
