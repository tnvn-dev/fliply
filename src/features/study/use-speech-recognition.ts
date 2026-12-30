import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  canUseOnDeviceSpeech, createSpeechUtterance, getSpeechRecognitionConstructor, installOnDeviceSpeechPack,
  isSpeechRecognitionSupported, readOnDeviceSpeechAvailability, reduceSpeechUtterance, SPEECH_LANGUAGE,
  SPEECH_MAX_ALTERNATIVES,
  type SpeechErrorCode, type SpeechRecognitionConstructor, type SpeechRecognitionLike, type SpeechReduction,
  type SpeechUtterance, type SpeechUtteranceEvent,
} from './speech-recognition';

export type SpeechStatus = 'idle' | 'preparing' | 'starting' | 'listening';

export interface UseSpeechRecognitionOptions {
  onTranscript: (alternatives: readonly string[]) => void;
  isEnabled?: boolean;
  resetKey?: string;
  lang?: string;
  createRecognition?: () => SpeechRecognitionLike;
}

export interface UseSpeechRecognitionResult {
  isSupported: boolean;
  canUseOnDeviceFallback: boolean;
  status: SpeechStatus;
  isListening: boolean;
  error?: SpeechErrorCode;
  start: () => void;
  stop: () => void;
  cancel: () => void;
  clearError: () => void;
}

interface ActiveSpeechSession {
  utterance: SpeechUtterance;
  recognition: SpeechRecognitionLike;
  shouldStop: boolean;
  isRemote: boolean;
  canUseOnDevice: boolean;
}

// Remember a failed cloud attempt for the rest of this page session so later taps try on-device speech first.
let shouldPreferOnDeviceSpeech = false;

function detachRecognition(recognition: SpeechRecognitionLike) {
  recognition.onstart = null;
  recognition.onresult = null;
  recognition.onnomatch = null;
  recognition.onerror = null;
  recognition.onend = null;
}

function mapStartError(error: unknown): SpeechErrorCode {
  const name = error && typeof error === 'object' && 'name' in error ? String(error.name) : '';
  return name === 'NotAllowedError' || name === 'SecurityError' ? 'permission' : 'failed';
}

function createRecognitionInstance(Constructor?: SpeechRecognitionConstructor) {
  if (!Constructor) return null;
  try { return new Constructor(); } catch { return null; }
}

export function useSpeechRecognition(options: UseSpeechRecognitionOptions): UseSpeechRecognitionResult {
  const { onTranscript, isEnabled = true, resetKey, lang = SPEECH_LANGUAGE, createRecognition } = options;
  const [status, setStatus] = useState<SpeechStatus>('idle');
  const [error, setError] = useState<SpeechErrorCode>();
  const [canUseOnDeviceFallback, setCanUseOnDeviceFallback] = useState(false);
  const sessionRef = useRef<ActiveSpeechSession | null>(null);
  const pendingPrepareIdRef = useRef(0);
  const nextPrepareIdRef = useRef(1);
  const nextUtteranceIdRef = useRef(0);
  const onTranscriptRef = useRef(onTranscript);
  const isSupported = createRecognition !== undefined || isSpeechRecognitionSupported();

  // Recognition events read the latest callback after each commit, so a result cannot act on stale props.
  useLayoutEffect(() => {
    onTranscriptRef.current = onTranscript;
  });

  const abortSession = useCallback(() => {
    pendingPrepareIdRef.current = 0;
    const session = sessionRef.current;
    if (!session) return;
    sessionRef.current = null;
    session.utterance = { ...session.utterance, isSettled: true };
    detachRecognition(session.recognition);
    try { session.recognition.abort(); } catch { /* The recognition already stopped. */ }
  }, []);

  useEffect(() => () => abortSession(), [abortSession]);

  useEffect(() => {
    pendingPrepareIdRef.current = 0;
    setStatus('idle');
    setError(undefined);
    return abortSession;
  }, [isEnabled, resetKey, abortSession]);

  function finishSession(session: ActiveSpeechSession, reduction: SpeechReduction) {
    if (sessionRef.current !== session) return;
    sessionRef.current = null;
    session.utterance = reduction.utterance;
    detachRecognition(session.recognition);
    try { session.recognition.abort(); } catch { /* The recognition already stopped. */ }
    setStatus('idle');
    if (reduction.error === 'network' && session.isRemote && session.canUseOnDevice) {
      shouldPreferOnDeviceSpeech = true;
    }
    if (reduction.transcript) onTranscriptRef.current(reduction.transcript);
    else if (reduction.error) setError(reduction.error);
  }

  function stopRecognition(session: ActiveSpeechSession) {
    try { session.recognition.stop(); } catch { /* The final result or end event will still arrive. */ }
  }

  function handleEvent(session: ActiveSpeechSession, event: SpeechUtteranceEvent) {
    if (sessionRef.current !== session) return;
    const reduction = reduceSpeechUtterance(session.utterance, event);
    session.utterance = reduction.utterance;
    if (reduction.utterance.isSettled) {
      finishSession(session, reduction);
      return;
    }
    if (event.type === 'started') {
      setStatus('listening');
      if (session.shouldStop) stopRecognition(session);
    }
  }

  function beginSession(Constructor: SpeechRecognitionConstructor | undefined, isLocal: boolean) {
    const recognition = createRecognition ? createRecognition() : createRecognitionInstance(Constructor);
    if (!recognition) {
      setError('unsupported');
      setStatus('idle');
      return;
    }
    if (isLocal) recognition.processLocally = true;
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = SPEECH_MAX_ALTERNATIVES;
    const session: ActiveSpeechSession = {
      utterance: createSpeechUtterance(nextUtteranceIdRef.current),
      recognition,
      shouldStop: false,
      isRemote: !isLocal,
      canUseOnDevice: Constructor !== undefined && canUseOnDeviceSpeech(Constructor),
    };
    nextUtteranceIdRef.current += 1;
    sessionRef.current = session;
    setError(undefined);
    setStatus('starting');
    recognition.onstart = () => handleEvent(session, { type: 'started' });
    recognition.onresult = event => handleEvent(session, { type: 'result', results: event.results, resultIndex: event.resultIndex });
    recognition.onnomatch = () => handleEvent(session, { type: 'error', code: 'no-speech' });
    recognition.onerror = event => handleEvent(session, { type: 'error', code: event.error });
    recognition.onend = () => handleEvent(session, { type: 'end' });
    try {
      recognition.start();
    } catch (startError) {
      finishSession(session, {
        utterance: { ...session.utterance, isSettled: true },
        error: mapStartError(startError),
      });
    }
  }

  async function prepareSession(Constructor: SpeechRecognitionConstructor, prepareId: number) {
    const availability = await readOnDeviceSpeechAvailability(Constructor, lang);
    if (pendingPrepareIdRef.current !== prepareId) return;
    if (availability === 'available') {
      pendingPrepareIdRef.current = 0;
      beginSession(Constructor, true);
      return;
    }
    const canDownload = availability === 'downloadable' || availability === 'downloading';
    if (canDownload && shouldPreferOnDeviceSpeech) {
      setCanUseOnDeviceFallback(true);
      setStatus('preparing');
      const isInstalled = await installOnDeviceSpeechPack(Constructor, lang);
      if (pendingPrepareIdRef.current !== prepareId) return;
      pendingPrepareIdRef.current = 0;
      if (isInstalled) {
        beginSession(Constructor, true);
        return;
      }
      shouldPreferOnDeviceSpeech = false;
      setCanUseOnDeviceFallback(false);
      beginSession(Constructor, false);
      return;
    }
    pendingPrepareIdRef.current = 0;
    setCanUseOnDeviceFallback(canDownload);
    beginSession(Constructor, false);
  }

  function start() {
    if (!isEnabled || sessionRef.current || pendingPrepareIdRef.current) return;
    setError(undefined);
    if (createRecognition) {
      beginSession(undefined, false);
      return;
    }
    const Constructor = getSpeechRecognitionConstructor();
    if (!Constructor) {
      setError('unsupported');
      return;
    }
    if (!canUseOnDeviceSpeech(Constructor)) {
      beginSession(Constructor, false);
      return;
    }
    const prepareId = nextPrepareIdRef.current;
    nextPrepareIdRef.current += 1;
    pendingPrepareIdRef.current = prepareId;
    setStatus('starting');
    void prepareSession(Constructor, prepareId);
  }

  function stop() {
    const session = sessionRef.current;
    if (!session) {
      if (pendingPrepareIdRef.current) {
        pendingPrepareIdRef.current = 0;
        setStatus('idle');
      }
      return;
    }
    session.shouldStop = true;
    if (session.utterance.phase === 'listening') stopRecognition(session);
  }

  function cancel() {
    abortSession();
    setStatus('idle');
  }

  function clearError() {
    setError(undefined);
  }

  return {
    isSupported,
    canUseOnDeviceFallback,
    status,
    isListening: status !== 'idle',
    error,
    start,
    stop,
    cancel,
    clearError,
  };
}
