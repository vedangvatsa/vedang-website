'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink, Mic, MicOff } from 'lucide-react';

interface ReaderCard {
  id: string;
  title: string;
  extract: string;
  image: string;
  url: string;
  sourceLabel: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

const NEXT_WORDS = new Set(['ok', 'okay', 'next', 'skip', 'forward']);
const BACK_WORDS = new Set(['back', 'previous', 'prev']);
const TRIGGER_COOLDOWN_MS = 700;

function shuffleCards<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function SayReader() {
  const [cards, setCards] = useState<ReaderCard[]>([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [micActive, setMicActive] = useState(false);
  const [manualOnly, setManualOnly] = useState(false);
  const [statusText, setStatusText] = useState<string>('');
  const [errorText, setErrorText] = useState<string>('');
  const [speechSupported, setSpeechSupported] = useState(true);
  const [failedImgs, setFailedImgs] = useState<Record<string, boolean>>({});

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const micActiveRef = useRef(false);
  const startedRef = useRef(false);
  const lastTriggerAtRef = useRef(0);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const restartDelayRef = useRef(150);
  const triggeredCountRef = useRef<Record<number, number>>({});
  const finalizedIndicesRef = useRef<Set<number>>(new Set());
  const cardsLengthRef = useRef(0);

  useEffect(() => {
    const SpeechRec =
      typeof window !== 'undefined'
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : undefined;
    if (!SpeechRec) {
      setSpeechSupported(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadPool() {
      try {
        const [techRes, glossaryRes] = await Promise.all([
          fetch('/data/blink/tech-pages.json'),
          fetch('/data/blink/glossary-pages.json'),
        ]);
        if (!techRes.ok || !glossaryRes.ok) {
          throw new Error('Failed to fetch reading deck');
        }
        const [techData, glossaryData] = await Promise.all([
          techRes.json(),
          glossaryRes.json(),
        ]);

        if (cancelled) return;

        const combined: ReaderCard[] = [
          ...(Array.isArray(techData) ? techData : []).map(
            (item: {
              id?: string;
              title: string;
              extract: string;
              thumbnail?: string;
              image?: string;
              url: string;
            }) => ({
              id: item.id || item.title,
              title: item.title,
              extract: item.extract,
              image: item.thumbnail || item.image || '',
              url: item.url,
              sourceLabel: 'Read more',
            })
          ),
          ...(Array.isArray(glossaryData) ? glossaryData : []).map(
            (item: {
              id?: string;
              title: string;
              extract: string;
              thumbnail?: string;
              image?: string;
              url: string;
            }) => ({
              id: item.id || item.title,
              title: item.title,
              extract: item.extract,
              image: item.thumbnail || item.image || '',
              url: item.url,
              sourceLabel: 'Read more',
            })
          ),
        ].filter((c) => c.title && c.extract && c.image);

        setCards(shuffleCards(combined));
      } catch {
        if (!cancelled) {
          setErrorText('Failed to load reading deck.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    loadPool();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    cardsLengthRef.current = cards.length;
  }, [cards.length]);

  useEffect(() => {
    startedRef.current = micActive || manualOnly;
  }, [micActive, manualOnly]);

  const goNext = useCallback(() => {
    const len = cardsLengthRef.current;
    if (!len) return;
    setIndex((prev) => (prev + 1) % len);
  }, []);

  const goPrev = useCallback(() => {
    const len = cardsLengthRef.current;
    if (!len) return;
    setIndex((prev) => (prev - 1 + len) % len);
  }, []);

  const stopMic = useCallback(() => {
    micActiveRef.current = false;
    setMicActive(false);
    setStatusText('');
    triggeredCountRef.current = {};
    finalizedIndicesRef.current.clear();
    restartDelayRef.current = 150;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
      recognitionRef.current = null;
    }
  }, []);

  const startMic = useCallback(() => {
    const SpeechRec =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechSupported(false);
      setManualOnly(true);
      setErrorText('Voice recognition is not supported in this browser.');
      return;
    }

    stopMic();
    setErrorText('');
    setManualOnly(false);
    micActiveRef.current = true;
    setMicActive(true);
    setStatusText('Listening · say "ok" or "next"');

    const recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      triggeredCountRef.current = {};
      finalizedIndicesRef.current.clear();
      restartDelayRef.current = 150;
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      restartDelayRef.current = 150;
      const now = Date.now();

      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (finalizedIndicesRef.current.has(i)) continue;

        const result = event.results[i];
        const transcript = result[0]?.transcript?.toLowerCase() || '';
        const words = transcript
          .replace(/[.']/g, '')
          .replace(/[^a-z\s]/g, ' ')
          .split(/\s+/)
          .filter(Boolean);

        const commands = words.filter(
          (w) => NEXT_WORDS.has(w) || BACK_WORDS.has(w)
        );
        const alreadyTriggered = triggeredCountRef.current[i] ?? 0;

        if (commands.length < alreadyTriggered && now - lastTriggerAtRef.current > 1200) {
          triggeredCountRef.current[i] = commands.length;
        }

        const currentTriggered = triggeredCountRef.current[i] ?? 0;
        for (let cIdx = currentTriggered; cIdx < commands.length; cIdx++) {
          const word = commands[cIdx];
          triggeredCountRef.current[i] = cIdx + 1;

          if (now - lastTriggerAtRef.current < TRIGGER_COOLDOWN_MS) continue;

          lastTriggerAtRef.current = now;
          setStatusText(`Heard "${word}"`);
          if (NEXT_WORDS.has(word)) {
            goNext();
          } else {
            goPrev();
          }
        }

        if (result.isFinal) {
          finalizedIndicesRef.current.add(i);
        }
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (
        event.error === 'not-allowed' ||
        event.error === 'service-not-allowed'
      ) {
        micActiveRef.current = false;
        setMicActive(false);
        setManualOnly(true);
        setErrorText('Microphone access denied. Use Spacebar or Tap instead.');
      } else if (event.error === 'audio-capture') {
        micActiveRef.current = false;
        setMicActive(false);
        setManualOnly(true);
        setErrorText('No microphone found. Use Spacebar or Tap instead.');
      } else if (event.error === 'network') {
        restartDelayRef.current = 1200;
        setStatusText('Voice service unavailable · retrying');
      }
    };

    recognition.onend = () => {
      if (micActiveRef.current) {
        restartTimerRef.current = setTimeout(() => {
          if (!micActiveRef.current) return;
          try {
            recognition.start();
          } catch {
            // ignore restart race
          }
        }, restartDelayRef.current);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setErrorText('Could not start microphone.');
      stopMic();
    }
  }, [goNext, goPrev, stopMic]);

  useEffect(() => {
    return () => {
      stopMic();
    };
  }, [stopMic]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!startedRef.current) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLButtonElement ||
        e.target instanceof HTMLAnchorElement
      ) {
        return;
      }
      if (e.code === 'Space' || e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev]);

  const card = cards[index];
  const needsConsent = !micActive && !manualOnly;

  return (
    <main className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-background text-foreground select-none">
      {needsConsent ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6">
          <div className="w-full max-w-2xl space-y-6">
            <p className="text-xl leading-relaxed text-foreground sm:text-2xl">
              This page changes every time you say &ldquo;ok&rdquo; or
              &ldquo;next&rdquo; (or &ldquo;back&rdquo;). It needs your
              microphone to hear you.
            </p>
            {errorText ? (
              <p className="text-sm text-red-500">{errorText}</p>
            ) : null}
            <div className="flex flex-wrap items-center gap-3">
              {speechSupported ? (
                <button
                  type="button"
                  onClick={startMic}
                  className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition hover:opacity-90"
                >
                  <Mic className="h-4 w-4" />
                  Allow microphone
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setManualOnly(true)}
                className="inline-flex items-center gap-2 rounded-full border border-border/60 px-5 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted/50"
              >
                Use Spacebar / Tap
              </button>
            </div>
          </div>
        </div>
      ) : loading || !card ? (
        <div className="flex flex-1 items-center justify-center px-6 text-sm text-muted-foreground">
          {errorText || 'Loading…'}
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-4 py-4 sm:px-8">
          <div
            onClick={goNext}
            className="flex min-h-0 h-full max-h-[820px] w-full max-w-2xl cursor-pointer flex-col justify-between gap-4 py-2"
          >
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-xl">
              {!failedImgs[card.id] ? (
                <img
                  key={card.id}
                  src={card.image}
                  alt={card.title}
                  referrerPolicy="no-referrer"
                  loading="eager"
                  decoding="async"
                  onError={() =>
                    setFailedImgs((prev) => ({ ...prev, [card.id]: true }))
                  }
                  className="max-h-full max-w-full object-contain"
                />
              ) : null}
            </div>

            <div className="shrink-0 space-y-2">
              <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {card.title}
              </h1>
              <p className="text-[15px] leading-relaxed text-muted-foreground sm:text-lg">
                {card.extract}
              </p>
            </div>

            <div
              className="flex items-center justify-between pt-1"
              onClick={(e) => e.stopPropagation()}
            >
              <a
                href={card.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:underline dark:text-blue-400"
              >
                {card.sourceLabel}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>

              <div className="flex items-center gap-2">
                {micActive ? (
                  <button
                    type="button"
                    onClick={stopMic}
                    title="Mute microphone"
                    className="inline-flex items-center gap-1.5 rounded-full border border-border/50 px-3 py-1.5 text-xs text-muted-foreground transition hover:bg-muted/50"
                  >
                    <Mic className="h-3.5 w-3.5 text-emerald-500" />
                    <span className="hidden sm:inline">
                      {statusText || 'Listening'}
                    </span>
                  </button>
                ) : speechSupported ? (
                  <button
                    type="button"
                    onClick={startMic}
                    title="Enable microphone"
                    className="inline-flex items-center gap-1.5 rounded-full border border-border/50 px-3 py-1.5 text-xs text-muted-foreground transition hover:bg-muted/50"
                  >
                    <MicOff className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Mic off</span>
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous card"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border/50 text-foreground transition hover:bg-muted/50"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next card"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border/50 text-foreground transition hover:bg-muted/50"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
