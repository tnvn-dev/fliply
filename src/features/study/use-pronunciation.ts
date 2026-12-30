import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getSpeechSynthesis, isSpeechSynthesisSupported, PRONUNCIATION_RATE,
  selectEnglishVoice, type SpeechVoiceLike,
} from './pronunciation';

export interface UsePronunciationOptions {
  // The English word/phrase to say. Playback is keyed to this so a card change stops audio.
  text?: string;
  // Optional pre-recorded audio URL. When present it is played instead of TTS.
  audioUrl?: string;
  // Reset key (e.g. card id); changing it stops any in-flight playback.
  resetKey?: string;
}

export interface UsePronunciationResult {
  isSupported: boolean;
  isPlaying: boolean;
  toggle: () => void;
  stop: () => void;
}

// Speak one English word. Prefers a bundled audio file; falls back to the browser's
// speechSynthesis voice. Everything is user-initiated, never autoplayed.
export function usePronunciation(options: UsePronunciationOptions): UsePronunciationResult {
  const { text, audioUrl, resetKey } = options;
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const voicesRef = useRef<SpeechVoiceLike[]>([]);
  const speechIdRef = useRef(0);
  const watchdogRef = useRef(0);
  const isSupported = !!audioUrl || isSpeechSynthesisSupported();

  // Load voices once; browsers populate the list asynchronously.
  useEffect(() => {
    const synthesis = getSpeechSynthesis();
    if (!synthesis) return;
    const load = () => { voicesRef.current = synthesis.getVoices() as unknown as SpeechVoiceLike[]; };
    load();
    // `speechSynthesis` isn't typed on window in all lib configs; guard the listener.
    const synthAny = window.speechSynthesis as unknown as { addEventListener?: (t: string, cb: () => void) => void; removeEventListener?: (t: string, cb: () => void) => void };
    synthAny.addEventListener?.('voiceschanged', load);
    return () => synthAny.removeEventListener?.('voiceschanged', load);
  }, []);

  const stop = useCallback(() => {
    speechIdRef.current += 1;
    window.clearTimeout(watchdogRef.current);
    watchdogRef.current = 0;
    audioRef.current?.pause();
    audioRef.current = null;
    getSpeechSynthesis()?.cancel();
    setIsPlaying(false);
  }, []);

  // Stop playback whenever the card or clip changes, and on unmount.
  useEffect(() => stop, [resetKey, text, audioUrl, stop]);

  const playAudioFile = useCallback((url: string) => {
    const audio = new Audio(url);
    audioRef.current = audio;
    const done = () => { if (audioRef.current === audio) { audioRef.current = null; setIsPlaying(false); } };
    audio.onended = done;
    audio.onerror = done;
    setIsPlaying(true);
    audio.play().catch(done);
  }, []);

  const playSpeech = useCallback((word: string) => {
    const synthesis = getSpeechSynthesis();
    if (!synthesis || !word.trim() || typeof SpeechSynthesisUtterance === 'undefined') return;
    synthesis.cancel();
    const voice = selectEnglishVoice(voicesRef.current);
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = voice?.lang ?? 'en-US';
    if (voice) utterance.voice = voice as unknown as SpeechSynthesisVoice;
    utterance.rate = PRONUNCIATION_RATE;
    const id = ++speechIdRef.current;
    window.clearTimeout(watchdogRef.current);
    const done = () => {
      if (speechIdRef.current !== id) return;
      window.clearTimeout(watchdogRef.current);
      watchdogRef.current = 0;
      setIsPlaying(false);
    };
    // Some engines (notably iOS Safari and Chrome after cancel) never fire `end`,
    // so stop the playing state after a bounded time instead of hanging forever.
    watchdogRef.current = window.setTimeout(done, Math.min(8_000, 2_000 + word.length * 250));
    utterance.onend = done;
    utterance.onerror = done;
    setIsPlaying(true);
    try {
      synthesis.speak(utterance);
      // Chrome pauses the queue on some platforms; resume keeps it running.
      synthesis.resume?.();
    } catch {
      done();
    }
  }, []);

  const toggle = useCallback(() => {
    if (isPlaying) { stop(); return; }
    if (!text?.trim()) return;
    if (audioUrl) playAudioFile(audioUrl); else playSpeech(text);
  }, [isPlaying, text, audioUrl, playAudioFile, playSpeech, stop]);

  return { isSupported, isPlaying, toggle, stop };
}
