export const SPEECH_LANGUAGE = 'en-US';
export const SPEECH_MAX_ALTERNATIVES = 5;

export interface SpeechRecognitionAlternativeLike {
  readonly transcript: string;
  readonly confidence: number;
}

export interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  readonly [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionResultListLike {
  readonly length: number;
  readonly [index: number]: SpeechRecognitionResultLike;
}

export interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

export interface SpeechRecognitionErrorEventLike {
  readonly error: string;
  readonly message: string;
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  processLocally?: boolean;
  onstart: ((event: Event) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onnomatch: ((event: Event) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: ((event: Event) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export type OnDeviceSpeechAvailability = 'available' | 'downloadable' | 'downloading' | 'unavailable';

export interface OnDeviceSpeechOptions {
  readonly langs: string[];
  readonly processLocally: true;
}

export interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionLike;
  available?: (options: OnDeviceSpeechOptions) => Promise<OnDeviceSpeechAvailability>;
  install?: (options: OnDeviceSpeechOptions) => Promise<boolean>;
}

export type SpeechErrorCode = 'unsupported' | 'permission' | 'no-speech' | 'network' | 'failed';

interface SpeechRecognitionWindow {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export function getSpeechRecognitionConstructor(scope: unknown = typeof window === 'undefined' ? undefined : window) {
  if (!scope || typeof scope !== 'object') return undefined;
  const candidate = scope as SpeechRecognitionWindow;
  const Constructor = candidate.SpeechRecognition ?? candidate.webkitSpeechRecognition;
  return typeof Constructor === 'function' ? Constructor : undefined;
}

export function isSpeechRecognitionSupported(scope?: unknown) {
  return getSpeechRecognitionConstructor(scope) !== undefined;
}

export function canUseOnDeviceSpeech(Constructor: SpeechRecognitionConstructor) {
  return typeof Constructor.available === 'function' && typeof Constructor.install === 'function';
}

// Chrome reports "downloadable" until this site asks to install the language pack.
export async function readOnDeviceSpeechAvailability(
  Constructor: SpeechRecognitionConstructor,
  lang: string,
): Promise<OnDeviceSpeechAvailability> {
  if (typeof Constructor.available !== 'function') return 'unavailable';
  try {
    const availability = await Constructor.available({ langs: [lang], processLocally: true });
    if (availability === 'available' || availability === 'downloadable' || availability === 'downloading') {
      return availability;
    }
    return 'unavailable';
  } catch {
    return 'unavailable';
  }
}

export async function installOnDeviceSpeechPack(Constructor: SpeechRecognitionConstructor, lang: string) {
  if (typeof Constructor.install !== 'function') return false;
  try {
    return await Constructor.install({ langs: [lang], processLocally: true });
  } catch {
    return false;
  }
}

export function mapSpeechError(errorCode: string): SpeechErrorCode | null {
  switch (errorCode) {
    case 'aborted': return null;
    case 'not-allowed':
    case 'service-not-allowed': return 'permission';
    case 'no-speech': return 'no-speech';
    case 'network': return 'network';
    default: return 'failed';
  }
}

export interface SpeechResultReading {
  readonly finalAlternatives: readonly string[];
  readonly interimAlternatives: readonly string[];
}

function readResultAlternatives(result: SpeechRecognitionResultLike) {
  const alternatives: string[] = [];
  for (let index = 0; index < result.length; index++) {
    const transcript = result[index]?.transcript?.trim() ?? '';
    if (transcript && !alternatives.includes(transcript)) alternatives.push(transcript);
  }
  return alternatives;
}

// Phrases can arrive as several final results; alternatives at the same index belong together.
function joinFinalAlternatives(finalResults: readonly SpeechRecognitionResultLike[]) {
  if (finalResults.length === 1) return readResultAlternatives(finalResults[0]);
  const alternativeCount = finalResults.reduce((count, result) => Math.max(count, result.length), 0);
  const alternatives: string[] = [];
  for (let index = 0; index < alternativeCount; index++) {
    const transcript = finalResults
      .map(result => result[index]?.transcript?.trim() ?? '')
      .filter(Boolean)
      .join(' ');
    if (transcript && !alternatives.includes(transcript)) alternatives.push(transcript);
  }
  return alternatives;
}

export function readSpeechResults(results: SpeechRecognitionResultListLike, resultIndex = 0): SpeechResultReading {
  const finalResults: SpeechRecognitionResultLike[] = [];
  let interimAlternatives: readonly string[] = [];
  for (let index = Math.max(0, resultIndex); index < results.length; index++) {
    const result = results[index];
    if (!result) continue;
    if (result.isFinal) {
      finalResults.push(result);
      continue;
    }
    const alternatives = readResultAlternatives(result);
    if (alternatives.length) interimAlternatives = alternatives;
  }
  return {
    finalAlternatives: finalResults.length ? joinFinalAlternatives(finalResults) : [],
    interimAlternatives,
  };
}

export type SpeechUtterancePhase = 'starting' | 'listening';

export interface SpeechUtterance {
  readonly id: number;
  readonly phase: SpeechUtterancePhase;
  readonly isSettled: boolean;
  readonly finalAlternatives: readonly string[] | null;
  readonly interimAlternatives: readonly string[];
}

export type SpeechUtteranceEvent =
  | { type: 'started' }
  | { type: 'result'; results: SpeechRecognitionResultListLike; resultIndex: number }
  | { type: 'end' }
  | { type: 'error'; code: string }
  | { type: 'abort' };

export interface SpeechReduction {
  readonly utterance: SpeechUtterance;
  readonly transcript?: readonly string[];
  readonly error?: SpeechErrorCode;
}

export function createSpeechUtterance(id: number): SpeechUtterance {
  return { id, phase: 'starting', isSettled: false, finalAlternatives: null, interimAlternatives: [] };
}

function settleUtterance(utterance: SpeechUtterance): SpeechReduction {
  const transcript = utterance.finalAlternatives ?? [];
  if (!transcript.length) {
    return { utterance: { ...utterance, isSettled: true }, error: 'no-speech' };
  }
  return { utterance: { ...utterance, isSettled: true }, transcript };
}

// Settles an utterance exactly once; every event after that is ignored.
export function reduceSpeechUtterance(utterance: SpeechUtterance, event: SpeechUtteranceEvent): SpeechReduction {
  if (utterance.isSettled) return { utterance };
  switch (event.type) {
    case 'started':
      return { utterance: { ...utterance, phase: 'listening' } };
    case 'result': {
      const { finalAlternatives, interimAlternatives } = readSpeechResults(event.results, event.resultIndex);
      if (!finalAlternatives.length) {
        return { utterance: { ...utterance, interimAlternatives } };
      }
      return settleUtterance({ ...utterance, finalAlternatives });
    }
    case 'end':
      if (utterance.interimAlternatives.length) {
        return settleUtterance({ ...utterance, finalAlternatives: utterance.interimAlternatives });
      }
      return { utterance: { ...utterance, isSettled: true }, error: 'no-speech' };
    case 'error': {
      const error = mapSpeechError(event.code);
      if (!error) return { utterance: { ...utterance, isSettled: true } };
      return { utterance: { ...utterance, isSettled: true }, error };
    }
    case 'abort':
      return { utterance: { ...utterance, isSettled: true } };
  }
}
