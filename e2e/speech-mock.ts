import type { Page } from '@playwright/test';

export interface SpeechScript {
  transcript?: string;
  alternatives?: string[];
  error?: string;
  delayMs?: number;
  hold?: boolean;
}

export interface SpeechMockOptions {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  processLocally: boolean;
}

export type LocalSpeechAvailability = 'available' | 'downloadable' | 'downloading' | 'unavailable';

export interface SpeechMockConfig {
  localAvailability?: LocalSpeechAvailability;
  installResult?: boolean;
}

export interface SpeechMockState {
  queue: SpeechScript[];
  starts: number;
  lastOptions: SpeechMockOptions | null;
  release: () => void;
  availableCalls: number;
  installCalls: number;
  localAvailability: LocalSpeechAvailability | null;
}

declare global {
  interface Window {
    __speechMock: SpeechMockState;
  }
}

// Installs a scriptable SpeechRecognition on every navigation, before app modules run.
export async function mockSpeechRecognition(page: Page, scripts: SpeechScript[] = [], config: SpeechMockConfig = {}) {
  await page.addInitScript(({ initialScripts, initialConfig }: {
    initialScripts: SpeechScript[]; initialConfig: SpeechMockConfig;
  }) => {
    type Handler = ((event: unknown) => void) | null;

    const state: SpeechMockState = {
      queue: [...initialScripts],
      starts: 0,
      lastOptions: null,
      release: () => {},
      availableCalls: 0,
      installCalls: 0,
      localAvailability: initialConfig.localAvailability ?? null,
    };
    window.__speechMock = state;

    function makeResultEvent(script: SpeechScript) {
      const transcripts = script.alternatives?.length ? script.alternatives : [script.transcript ?? ''];
      const result = Object.assign(
        transcripts.map((transcript, index) => ({ transcript, confidence: Math.max(0.5, 0.95 - index * 0.05) })),
        { isFinal: true },
      );
      return { resultIndex: 0, results: [result] };
    }

    class MockSpeechRecognition {
      lang = '';
      continuous = false;
      interimResults = false;
      maxAlternatives = 1;
      processLocally = false;
      onstart: Handler = null;
      onresult: Handler = null;
      onnomatch: Handler = null;
      onerror: Handler = null;
      onend: Handler = null;
      private isActive = false;
      private timerId = 0;
      private pending: SpeechScript | null = null;
      private captured: { onresult: Handler; onerror: Handler; onend: Handler } = { onresult: null, onerror: null, onend: null };

      start() {
        if (this.isActive) throw new DOMException('Recognition already started', 'InvalidStateError');
        this.isActive = true;
        state.starts += 1;
        state.lastOptions = {
          lang: this.lang, continuous: this.continuous, interimResults: this.interimResults,
          maxAlternatives: this.maxAlternatives, processLocally: this.processLocally,
        };
        this.captured = { onresult: this.onresult, onerror: this.onerror, onend: this.onend };
        this.onstart?.(new Event('start'));
        const script = state.queue.shift() ?? { error: 'no-speech' };
        this.pending = script;
        if (script.hold) state.release = () => this.finish(script, false);
        else this.timerId = window.setTimeout(() => this.finish(script, false), script.delayMs ?? 0);
      }

      private finish(script: SpeechScript, isLate: boolean) {
        if (isLate) {
          const handlers = this.captured;
          this.captured = { onresult: null, onerror: null, onend: null };
          if (!script.error) handlers.onresult?.(makeResultEvent(script));
          handlers.onend?.(new Event('end'));
          return;
        }
        if (!this.isActive) return;
        window.clearTimeout(this.timerId);
        this.timerId = 0;
        this.isActive = false;
        const handlers = { onresult: this.onresult, onerror: this.onerror, onend: this.onend };
        if (script.error) handlers.onerror?.({ error: script.error, message: script.error });
        else handlers.onresult?.(makeResultEvent(script));
        handlers.onend?.(new Event('end'));
      }

      stop() {
        if (!this.isActive) return;
        this.finish(this.pending ?? { transcript: '' }, false);
      }

      abort() {
        if (!this.isActive) return;
        window.clearTimeout(this.timerId);
        this.timerId = 0;
        this.isActive = false;
        const script = this.pending ?? { transcript: '' };
        state.release = () => this.finish(script, true);
        this.onerror?.({ error: 'aborted', message: 'aborted' });
        this.onend?.(new Event('end'));
      }
    }

    if (state.localAvailability !== null) {
      Object.assign(MockSpeechRecognition, {
        available: () => {
          state.availableCalls += 1;
          return Promise.resolve(state.localAvailability);
        },
        install: () => {
          state.installCalls += 1;
          if (initialConfig.installResult === false) return Promise.resolve(false);
          state.localAvailability = 'available';
          return Promise.resolve(true);
        },
      });
    }

    for (const name of ['SpeechRecognition', 'webkitSpeechRecognition']) {
      try { Object.defineProperty(window, name, { configurable: true, writable: true, value: MockSpeechRecognition }); }
      catch { (window as unknown as Record<string, unknown>)[name] = MockSpeechRecognition; }
    }
  }, { initialScripts: scripts, initialConfig: config });
}

export async function removeSpeechRecognition(page: Page) {
  await page.addInitScript(() => {
    for (const name of ['SpeechRecognition', 'webkitSpeechRecognition']) {
      try { Object.defineProperty(window, name, { configurable: true, writable: true, value: undefined }); }
      catch { (window as unknown as Record<string, unknown>)[name] = undefined; }
    }
  });
}

export async function queueSpeech(page: Page, ...scripts: SpeechScript[]) {
  await page.evaluate(items => { window.__speechMock.queue.push(...items); }, scripts);
}

export async function releaseSpeech(page: Page) {
  await page.evaluate(() => { window.__speechMock.release(); });
}

export async function readSpeechMock(page: Page) {
  return page.evaluate(() => ({
    starts: window.__speechMock.starts,
    lastOptions: window.__speechMock.lastOptions,
    availableCalls: window.__speechMock.availableCalls,
    installCalls: window.__speechMock.installCalls,
    localAvailability: window.__speechMock.localAvailability,
  }));
}

export interface PronunciationMockOptions {
  engine?: 'end' | 'error' | 'silent';
  delayMs?: number;
  voices?: Array<{ lang: string; name: string }>;
}

export interface SpokenWord {
  text: string;
  lang: string;
  voice: string | null;
  rate: number;
  realUtterance: boolean;
}

export interface PronunciationMockState {
  spoken: SpokenWord[];
  cancels: number;
  resumes: number;
}

declare global {
  interface Window {
    __pronunciationMock: PronunciationMockState;
  }
}

const DEFAULT_PRONUNCIATION_VOICES = [
  { lang: 'vi-VN', name: 'Linh' },
  { lang: 'en-GB', name: 'Daniel' },
  { lang: 'en-US', name: 'Samantha' },
];

// Installs a scriptable speechSynthesis on every navigation, before app modules run.
// `engine: 'silent'` never fires `end`, like Safari/Chrome engines that hang.
export async function mockSpeechSynthesis(page: Page, options: PronunciationMockOptions = {}) {
  await page.addInitScript(({ engine, delayMs, voices }: {
    engine: 'end' | 'error' | 'silent'; delayMs: number; voices: Array<{ lang: string; name: string }>;
  }) => {
    const state: PronunciationMockState = { spoken: [], cancels: 0, resumes: 0 };
    window.__pronunciationMock = state;
    let timer = 0;

    class MockUtterance {
      text: string;
      lang = '';
      voice: { lang: string; name: string } | null = null;
      rate = 1;
      onend: ((event?: unknown) => void) | null = null;
      onerror: ((event: { error?: string }) => void) | null = null;
      constructor(text = '') { this.text = text; }
    }

    const synthesis = {
      getVoices: () => voices.map(voice => ({ ...voice })),
      addEventListener: () => {},
      removeEventListener: () => {},
      speak(utterance: MockUtterance) {
        state.spoken.push({
          text: utterance.text,
          lang: utterance.lang,
          voice: utterance.voice?.name ?? null,
          rate: utterance.rate,
          realUtterance: utterance instanceof MockUtterance,
        });
        window.clearTimeout(timer);
        if (engine === 'silent') return;
        timer = window.setTimeout(() => {
          if (engine === 'error') utterance.onerror?.({ error: 'synthesis-failed' });
          else utterance.onend?.(new Event('end'));
        }, delayMs);
      },
      cancel() {
        state.cancels += 1;
        window.clearTimeout(timer);
        timer = 0;
      },
      resume() { state.resumes += 1; },
    };

    for (const [name, value] of [['speechSynthesis', synthesis], ['SpeechSynthesisUtterance', MockUtterance]] as const) {
      try { Object.defineProperty(window, name, { configurable: true, writable: true, value }); }
      catch { (window as unknown as Record<string, unknown>)[name] = value; }
    }
  }, {
    engine: options.engine ?? 'end',
    delayMs: options.delayMs ?? 0,
    voices: options.voices ?? DEFAULT_PRONUNCIATION_VOICES,
  });
}

export async function removeSpeechSynthesis(page: Page) {
  await page.addInitScript(() => {
    for (const name of ['speechSynthesis', 'SpeechSynthesisUtterance']) {
      try { Object.defineProperty(window, name, { configurable: true, writable: true, value: undefined }); }
      catch { (window as unknown as Record<string, unknown>)[name] = undefined; }
    }
  });
}

export async function readPronunciationMock(page: Page) {
  return page.evaluate(() => window.__pronunciationMock);
}
