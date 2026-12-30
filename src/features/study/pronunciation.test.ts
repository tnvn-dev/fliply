import {
  isSpeechSynthesisSupported, PRONUNCIATION_RATE, selectEnglishVoice,
  type SpeechVoiceLike,
} from './pronunciation';

function voice(lang: string, name = lang): SpeechVoiceLike {
  return { lang, name };
}

afterEach(() => vi.unstubAllGlobals());

describe('speech synthesis detection', () => {
  it('is unsupported without window or speechSynthesis', () => {
    expect(isSpeechSynthesisSupported()).toBe(false);
  });

  it('is supported when window.speechSynthesis.speak exists', () => {
    vi.stubGlobal('window', {
      speechSynthesis: { speak: () => {}, getVoices: () => [], cancel: () => {} },
    });
    expect(isSpeechSynthesisSupported()).toBe(true);
  });

  it('ignores speechSynthesis objects without a speak function', () => {
    vi.stubGlobal('window', { speechSynthesis: { getVoices: () => [] } });
    expect(isSpeechSynthesisSupported()).toBe(false);
  });
});

describe('selectEnglishVoice', () => {
  it('prefers en-US over other English voices', () => {
    const voices = [voice('en-GB'), voice('en-US'), voice('fr-FR')];
    expect(selectEnglishVoice(voices)?.lang).toBe('en-US');
  });

  it('prefers en-GB when en-US is absent', () => {
    const voices = [voice('en-AU'), voice('en-GB'), voice('fr-FR')];
    expect(selectEnglishVoice(voices)?.lang).toBe('en-GB');
  });

  it('falls back to any regional English voice, then the first English voice', () => {
    const voices = [voice('vi-VN'), voice('en-AU'), voice('en-CA')];
    expect(selectEnglishVoice(voices)?.lang).toBe('en-AU');

    const onlyGeneric = [voice('fr-FR'), voice('en')];
    expect(selectEnglishVoice(onlyGeneric)?.lang).toBe('en');
  });

  it('returns undefined when no English voice exists', () => {
    expect(selectEnglishVoice([voice('vi-VN'), voice('fr-FR')])).toBeUndefined();
    expect(selectEnglishVoice([])).toBeUndefined();
  });

  it('matches language codes case-insensitively', () => {
    const voices = [voice('EN-us'), voice('en-GB')];
    expect(selectEnglishVoice(voices)?.lang).toBe('EN-us');
  });
});

describe('pronunciation rate', () => {
  it('speaks slightly slower than normal for single words', () => {
    expect(PRONUNCIATION_RATE).toBeLessThan(1);
    expect(PRONUNCIATION_RATE).toBeGreaterThan(0.5);
  });
});
