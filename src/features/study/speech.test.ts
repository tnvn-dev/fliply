import { checkSpeechAnswer, cleanSpeechTranscript } from './speech';

describe('speech transcript cleaning', () => {
  it('removes sentence punctuation and collapses spacing', () => {
    expect(cleanSpeechTranscript('  Air conditioner.  ')).toBe('Air conditioner');
    expect(cleanSpeechTranscript('air, conditioner!')).toBe('air conditioner');
    expect(cleanSpeechTranscript('"gas stove?"')).toBe('gas stove');
    expect(cleanSpeechTranscript('“ceiling fan”')).toBe('ceiling fan');
    expect(cleanSpeechTranscript('blender…')).toBe('blender');
    expect(cleanSpeechTranscript('blender...')).toBe('blender');
  });

  it('keeps hyphens and apostrophes for answer normalization', () => {
    expect(cleanSpeechTranscript("newsagent's")).toBe("newsagent's");
    expect(cleanSpeechTranscript('air-conditioner')).toBe('air-conditioner');
    expect(cleanSpeechTranscript('newsagent’s.')).toBe('newsagent’s');
  });
});

describe('speech answer matching', () => {
  it.each([
    ['air conditioner', 'Air Conditioner.'],
    ['air conditioner', 'air-conditioner'],
    ['antenna', '  ANTENNA!  '],
    ['MP3 player', 'mp3 player.'],
    ['PC', 'PC'],
    ['PC', 'pc.'],
    ['a.m.', 'A.M.'],
    ['p.m.', 'P M'],
    ['p.m.', 'PM.'],
    ['fridge/refrigerator', 'refrigerator'],
    ['fridge/refrigerator', 'Fridge.'],
    ['gas stove', 'gas stove?'],
    ['gas cooker', 'Gas Cooker'],
    ['ceiling fan', 'ceiling, fan'],
    ["newsagent's", 'newsagent’s'],
    ['television/TV', 'TV.'],
  ])('accepts %s when heard as %s', (word, transcript) => {
    expect(checkSpeechAnswer(word, [transcript])).toBe('correct');
  });

  it.each([
    ['air conditioner', 'fan'],
    ['gas cooker', 'gas stove'],
    ['gas stove', 'gas cooker'],
    ['man', 'men'],
    ['MP3 player', 'mp player'],
    ['PC', 'P C'],
    ['p.m.', 'A.M.'],
    ['fridge/refrigerator', 'freezer'],
  ])('rejects %s when heard as %s', (word, transcript) => {
    expect(checkSpeechAnswer(word, [transcript])).toBe('incorrect');
  });

  it('reports empty when nothing usable was heard', () => {
    expect(checkSpeechAnswer('air conditioner', [])).toBe('empty');
    expect(checkSpeechAnswer('air conditioner', ['', '   '])).toBe('empty');
    expect(checkSpeechAnswer('air conditioner', ['...', '"?"'])).toBe('empty');
  });

  it('accepts when any recognized alternative matches', () => {
    expect(checkSpeechAnswer('gas stove', ['gas cooker', 'gas stove', 'gas store'])).toBe('correct');
    expect(checkSpeechAnswer('MP3 player', ['mp three player', 'MP3 player'])).toBe('correct');
  });

  it('rejects when every non-empty alternative is wrong', () => {
    expect(checkSpeechAnswer('gas stove', ['gas cooker', 'gas store'])).toBe('incorrect');
    expect(checkSpeechAnswer('air conditioner', ['', 'air condition'])).toBe('incorrect');
  });
});
