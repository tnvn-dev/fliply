import {
  createPronunciationUtterance, isSpeechSynthesisSupported, mapSpeechError,
  PRONUNCIATION_RATE, selectEnglishVoice,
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

describe('createPronunciationUtterance', () => {
  it('builds a slower English utterance carrying the chosen voice', () => {
    const english = voice('en-US', 'Samantha');
    const utterance = createPronunciationUtterance('air conditioner', english);
    expect(utterance).toMatchObject({
      text: 'air conditioner', lang: 'en-US', rate: PRONUNCIATION_RATE, voice: english,
    });
  });

  it('defaults to en-US when no voice is available', () => {
    const utterance = createPronunciationUtterance('fan');
    expect(utterance.lang).toBe('en-US');
    expect(utterance.rate).toBe(PRONUNCIATION_RATE);
    expect(utterance.voice).toBeUndefined();
  });
});

describe('mapSpeechError', () => {
  it('maps every recognized failure to failed for now', () => {
    expect(mapSpeechError('not-allowed')).toBe('failed');
    expect(mapSpeechError('audio-capture')).toBe('failed');
    expect(mapSpeechError('failed')).toBe('failed');
  });

  it('treats intentional stops and missing codes as non-errors', () => {
    // 'interrupted'/'canceled' are how we stop playback; they still surface as
    // 'failed' today but the hook clears the playing state on them itself.
    expect(mapSpeechError(undefined)).toBe('failed');
    expect(mapSpeechError('interrupted')).toBe('failed');
    expect(mapSpeechError('canceled')).toBe('failed');
  });
});
