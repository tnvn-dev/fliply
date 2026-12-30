import {
  canUseOnDeviceSpeech, createSpeechUtterance, getSpeechRecognitionConstructor, installOnDeviceSpeechPack,
  isSpeechRecognitionSupported, mapSpeechError, readOnDeviceSpeechAvailability, readSpeechResults,
  reduceSpeechUtterance,
  type OnDeviceSpeechAvailability, type OnDeviceSpeechOptions, type SpeechRecognitionConstructor,
  type SpeechRecognitionResultLike, type SpeechRecognitionResultListLike, type SpeechUtterance,
} from './speech-recognition';

function createResult(transcripts: string[], isFinal = true): SpeechRecognitionResultLike {
  const alternatives = transcripts.map(transcript => ({ transcript, confidence: 0.9 }));
  return Object.assign(alternatives, { isFinal });
}

function createResultList(...results: SpeechRecognitionResultLike[]): SpeechRecognitionResultListLike {
  return results;
}

function startedUtterance(): SpeechUtterance {
  return reduceSpeechUtterance(createSpeechUtterance(1), { type: 'started' }).utterance;
}

describe('speech recognition detection', () => {
  class FakeRecognition {}

  it('prefers SpeechRecognition and falls back to webkitSpeechRecognition', () => {
    expect(getSpeechRecognitionConstructor({ SpeechRecognition: FakeRecognition }))
      .toBe(FakeRecognition as unknown as SpeechRecognitionConstructor);
    expect(getSpeechRecognitionConstructor({ webkitSpeechRecognition: FakeRecognition }))
      .toBe(FakeRecognition as unknown as SpeechRecognitionConstructor);
    expect(getSpeechRecognitionConstructor({
      SpeechRecognition: FakeRecognition, webkitSpeechRecognition: class Other {},
    })).toBe(FakeRecognition as unknown as SpeechRecognitionConstructor);
  });

  it('reports unsupported browsers and ignores non-constructors', () => {
    expect(getSpeechRecognitionConstructor({})).toBeUndefined();
    expect(getSpeechRecognitionConstructor(null)).toBeUndefined();
    expect(getSpeechRecognitionConstructor({ SpeechRecognition: 'yes' })).toBeUndefined();
    expect(isSpeechRecognitionSupported({})).toBe(false);
    expect(isSpeechRecognitionSupported({ webkitSpeechRecognition: FakeRecognition })).toBe(true);
  });
});

describe('speech error mapping', () => {
  it.each([
    ['not-allowed', 'permission'],
    ['service-not-allowed', 'permission'],
    ['no-speech', 'no-speech'],
    ['network', 'network'],
    ['audio-capture', 'failed'],
    ['language-not-supported', 'failed'],
    ['bad-grammar', 'failed'],
  ])('maps %s to %s', (code, expected) => {
    expect(mapSpeechError(code)).toBe(expected);
  });

  it('keeps an intentional abort silent', () => {
    expect(mapSpeechError('aborted')).toBeNull();
  });
});

describe('speech result reading', () => {
  it('returns trimmed, non-empty, unique alternatives from the final result', () => {
    const results = createResultList(createResult([' Air conditioner. ', '', 'Air conditioner.', 'air condition']));
    expect(readSpeechResults(results, 0).finalAlternatives).toEqual(['Air conditioner.', 'air condition']);
  });

  it('joins phrases split across several final results by alternative index', () => {
    const results = createResultList(
      createResult(['air', 'hair']),
      createResult(['conditioner', 'condition']),
    );
    expect(readSpeechResults(results, 0).finalAlternatives).toEqual(['air conditioner', 'hair condition']);
  });

  it('keeps interim alternatives separate until a final result arrives', () => {
    const results = createResultList(createResult(['air'], false));
    expect(readSpeechResults(results, 0)).toEqual({ finalAlternatives: [], interimAlternatives: ['air'] });
  });

  it('skips results before resultIndex', () => {
    const results = createResultList(createResult(['old']), createResult(['new']));
    expect(readSpeechResults(results, 1).finalAlternatives).toEqual(['new']);
  });
});

describe('speech utterance reduction', () => {
  it('ignores interim results until the final result settles with every alternative', () => {
    const interim = reduceSpeechUtterance(startedUtterance(), {
      type: 'result', resultIndex: 0, results: createResultList(createResult(['air'], false)),
    });
    expect(interim.utterance.isSettled).toBe(false);
    expect(interim.utterance.interimAlternatives).toEqual(['air']);

    const final = reduceSpeechUtterance(interim.utterance, {
      type: 'result', resultIndex: 0, results: createResultList(createResult(['air conditioner', 'air condition'])),
    });
    expect(final.utterance.isSettled).toBe(true);
    expect(final.transcript).toEqual(['air conditioner', 'air condition']);
    expect(final.error).toBeUndefined();
  });

  it('emits once when end arrives after the final result', () => {
    const settled = reduceSpeechUtterance(startedUtterance(), {
      type: 'result', resultIndex: 0, results: createResultList(createResult(['antenna'])),
    });
    const ended = reduceSpeechUtterance(settled.utterance, { type: 'end' });
    expect(ended.utterance).toBe(settled.utterance);
    expect(ended.transcript).toBeUndefined();
    expect(ended.error).toBeUndefined();
  });

  it('settles with the interim transcript when the engine ends without a final result', () => {
    const interim = reduceSpeechUtterance(startedUtterance(), {
      type: 'result', resultIndex: 0, results: createResultList(createResult(['gas stove'], false)),
    });
    const ended = reduceSpeechUtterance(interim.utterance, { type: 'end' });
    expect(ended.utterance.isSettled).toBe(true);
    expect(ended.transcript).toEqual(['gas stove']);
  });

  it('reports no-speech when the engine ends with nothing heard', () => {
    const ended = reduceSpeechUtterance(startedUtterance(), { type: 'end' });
    expect(ended.utterance.isSettled).toBe(true);
    expect(ended.error).toBe('no-speech');
    expect(ended.transcript).toBeUndefined();
  });

  it('settles once with a mapped error and ignores the trailing end and abort errors', () => {
    const failed = reduceSpeechUtterance(startedUtterance(), { type: 'error', code: 'not-allowed' });
    expect(failed.error).toBe('permission');
    expect(reduceSpeechUtterance(failed.utterance, { type: 'end' }).error).toBeUndefined();
    expect(reduceSpeechUtterance(failed.utterance, { type: 'error', code: 'aborted' }).error).toBeUndefined();
  });

  it('settles silently for an abort or an aborted error', () => {
    const aborted = reduceSpeechUtterance(startedUtterance(), { type: 'error', code: 'aborted' });
    expect(aborted.utterance.isSettled).toBe(true);
    expect(aborted.transcript).toBeUndefined();
    expect(aborted.error).toBeUndefined();

    const cancelled = reduceSpeechUtterance(startedUtterance(), { type: 'abort' });
    expect(cancelled.utterance.isSettled).toBe(true);
    expect(cancelled.transcript).toBeUndefined();
    expect(cancelled.error).toBeUndefined();
  });

  it('ignores every event after settlement', () => {
    const settled = reduceSpeechUtterance(startedUtterance(), {
      type: 'result', resultIndex: 0, results: createResultList(createResult(['air conditioner'])),
    }).utterance;
    for (const event of [
      { type: 'started' as const },
      { type: 'end' as const },
      { type: 'abort' as const },
      { type: 'error' as const, code: 'network' },
      { type: 'result' as const, resultIndex: 0, results: createResultList(createResult(['fan'])) },
    ]) {
      const reduction = reduceSpeechUtterance(settled, event);
      expect(reduction.utterance).toBe(settled);
      expect(reduction.transcript).toBeUndefined();
      expect(reduction.error).toBeUndefined();
    }
  });

  it('moves from starting to listening on start', () => {
    const utterance = createSpeechUtterance(3);
    expect(utterance.phase).toBe('starting');
    expect(reduceSpeechUtterance(utterance, { type: 'started' }).utterance.phase).toBe('listening');
  });
});

describe('on-device speech availability', () => {
  function createConstructor(
    available?: (options: OnDeviceSpeechOptions) => Promise<OnDeviceSpeechAvailability>,
    install?: (options: OnDeviceSpeechOptions) => Promise<boolean>,
  ) {
    class FakeRecognition {}
    const Constructor = FakeRecognition as unknown as SpeechRecognitionConstructor;
    Constructor.available = available;
    Constructor.install = install;
    return Constructor;
  }

  it('requires both availability checks and package installation', () => {
    const both = createConstructor(async () => 'available', async () => true);
    expect(canUseOnDeviceSpeech(both)).toBe(true);
    expect(canUseOnDeviceSpeech(createConstructor(async () => 'available'))).toBe(false);
    expect(canUseOnDeviceSpeech(createConstructor(undefined, async () => true))).toBe(false);
  });

  it('reads the en-US on-device state and normalizes failures to unavailable', async () => {
    const optionsSeen: OnDeviceSpeechOptions[] = [];
    const Constructor = createConstructor(async options => {
      optionsSeen.push(options);
      return 'downloadable';
    });
    await expect(readOnDeviceSpeechAvailability(Constructor, 'en-US')).resolves.toBe('downloadable');
    expect(optionsSeen).toEqual([{ langs: ['en-US'], processLocally: true }]);

    const ready = createConstructor(async () => 'available');
    await expect(readOnDeviceSpeechAvailability(ready, 'en-US')).resolves.toBe('available');

    const rejected = createConstructor(async () => { throw new Error('blocked'); });
    await expect(readOnDeviceSpeechAvailability(rejected, 'en-US')).resolves.toBe('unavailable');

    const unsupported = createConstructor();
    await expect(readOnDeviceSpeechAvailability(unsupported, 'en-US')).resolves.toBe('unavailable');
  });

  it('installs the language pack and reports failures without throwing', async () => {
    const optionsSeen: OnDeviceSpeechOptions[] = [];
    const installed = createConstructor(async () => 'downloadable', async options => {
      optionsSeen.push(options);
      return true;
    });
    await expect(installOnDeviceSpeechPack(installed, 'en-US')).resolves.toBe(true);
    expect(optionsSeen).toEqual([{ langs: ['en-US'], processLocally: true }]);

    const declined = createConstructor(async () => 'downloadable', async () => false);
    await expect(installOnDeviceSpeechPack(declined, 'en-US')).resolves.toBe(false);

    const rejected = createConstructor(async () => 'downloadable', async () => { throw new Error('denied'); });
    await expect(installOnDeviceSpeechPack(rejected, 'en-US')).resolves.toBe(false);

    const unsupported = createConstructor(async () => 'downloadable');
    await expect(installOnDeviceSpeechPack(unsupported, 'en-US')).resolves.toBe(false);
  });
});
