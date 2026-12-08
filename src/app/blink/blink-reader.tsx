'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Eye, EyeOff, ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';

export interface BlinkCard {
  id: string;
  title: string;
  extract: string;
  thumbnail: string | null;
  url: string;
  topic: string;
  source: 'wiki' | 'glossary';
}

const BLINK_CLOSE_MIN = 0.28;
const BLINK_CLOSE_DELTA = 0.16;
const BLINK_OPEN_DELTA = 0.08;
const BLINK_SYMMETRY_MAX_DIFF = 0.28;
const WINK_STRONG = 0.52;
const WINK_WEAK_DELTA = 0.14;
const WINK_HOLD = 3;
const REFRACTORY_MS = 400;
const FACE_TOO_FAR_MIN_HEIGHT = 0.22; // landscape normalized [0..1] face height threshold
const FACE_TOO_FAR_PORTRAIT_HEIGHT = 0.16; // portrait phones are taller than wide
const FAR_FRAMES_THRESHOLD = 12;
const MISSING_FRAMES_THRESHOLD = 25;

const STARTER_CARDS: BlinkCard[] = [
  {
    id: 'wiki:Therac-25',
    title: 'Therac-25',
    extract:
      'The Therac-25 was a computer-controlled radiation therapy machine produced in 1982. A subtle race condition between operator keystrokes and hardware interlocks caused at least six massive radiation overdoses, becoming the most cited case study in safety-critical software.',
    thumbnail:
      'https://upload.wikimedia.org/wikipedia/commons/5/5c/Therac_25.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
    url: 'https://en.wikipedia.org/wiki/Therac-25',
    topic: 'Bugs & Hacks',
    source: 'wiki',
  },
  {
    id: 'glossary:mcp',
    title: 'Model Context Protocol (MCP)',
    extract:
      'Model Context Protocol is an open standard that lets AI models connect to external tools, databases, and APIs over a uniform JSON-RPC interface instead of custom one-off integrations.',
    thumbnail: '/images/glossary/mcp.svg?v=4',
    url: '/glossary/mcp',
    topic: 'AI',
    source: 'glossary',
  },
];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function BlinkReader() {
  const [started, setStarted] = useState(false);

  const [history, setHistory] = useState<BlinkCard[]>([]);
  const [pos, setPos] = useState(-1);
  const [blinks, setBlinks] = useState(0);
  const [blinkRate, setBlinkRate] = useState<number | null>(null);
  const [camStatus, setCamStatus] = useState<'idle' | 'loading' | 'active' | 'off'>('idle');
  const [camNote, setCamNote] = useState<string | null>(null);
  const [distanceIssue, setDistanceIssue] = useState<'none' | 'too-far' | 'no-face'>('none');
  const [showCam, setShowCam] = useState(true);
  const [showDebug, setShowDebug] = useState(false);
  const [debugText, setDebugText] = useState('');
  const [failedImgs, setFailedImgs] = useState<Record<string, true>>({});
  const [tipsOpen, setTipsOpen] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const tipsRef = useRef<HTMLDivElement>(null);

  // Playback / queue refs to avoid stale closures in animation loop
  const deckRef = useRef<BlinkCard[]>(STARTER_CARDS);
  const deckIdxRef = useRef(0);
  const historyRef = useRef<BlinkCard[]>([]);
  const posRef = useRef(-1);
  const blinkTimesRef = useRef<number[]>([]);
  const camStartRef = useRef(0);
  const startedRef = useRef(false);

  // Face tracking refs
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const landmarkerPromiseRef = useRef<Promise<any> | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const landmarkerRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const startingCamRef = useRef(false);
  const eyesClosedRef = useRef(false);
  const blinkBaselineRef = useRef(0.12);
  const lastActionRef = useRef(0);
  const lastFrameTimeRef = useRef(-1);
  const lastDetectTsRef = useRef(0);
  const winkFramesRef = useRef(0);
  const farFramesRef = useRef(0);
  const missingFramesRef = useRef(0);
  const distanceIssueRef = useRef<'none' | 'too-far' | 'no-face'>('none');
  const showDebugRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    showDebugRef.current = showDebug;
  }, [showDebug]);

  useEffect(() => {
    startedRef.current = started;
  }, [started]);

  // Pre-warm MediaPipe FaceLandmarker in background so camera starts immediately on click
  const getLandmarker = useCallback(() => {
    if (!landmarkerPromiseRef.current) {
      landmarkerPromiseRef.current = (async () => {
        const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');
        const wasmUrl = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
        const modelAssetPath =
          'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

        try {
          const files = await FilesetResolver.forVisionTasks(wasmUrl);
          return await FaceLandmarker.createFromOptions(files, {
            baseOptions: { modelAssetPath, delegate: 'GPU' },
            runningMode: 'VIDEO',
            outputFaceBlendshapes: true,
            numFaces: 1,
          });
        } catch {
          const cpuFiles = await FilesetResolver.forVisionTasks(wasmUrl);
          return await FaceLandmarker.createFromOptions(cpuFiles, {
            baseOptions: { modelAssetPath, delegate: 'CPU' },
            runningMode: 'VIDEO',
            outputFaceBlendshapes: true,
            numFaces: 1,
          });
        }
      })();
    }
    return landmarkerPromiseRef.current;
  }, []);

  useEffect(() => {
    void getLandmarker().catch(() => {
      // Ignored during background warmup; surfaced only if user activates camera
    });
  }, [getLandmarker]);

  const preloadNextImages = useCallback((fromIdx: number) => {
    const deck = deckRef.current;
    for (let offset = 0; offset < 2; offset++) {
      const candidate = deck[(fromIdx + offset) % Math.max(1, deck.length)];
      if (candidate?.thumbnail) {
        const img = new window.Image();
        img.referrerPolicy = 'no-referrer';
        img.src = candidate.thumbnail;
      }
    }
  }, []);

  // Load pre-verified 500 Wikipedia tech pages + 287 glossary cards on mount
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch('/data/blink/tech-pages.json').then((r) => (r.ok ? r.json() : [])),
      fetch('/data/blink/glossary-pages.json').then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([wikiRaw, glossaryRaw]) => {
        if (cancelled) return;
        const wikiCards: BlinkCard[] = Array.isArray(wikiRaw)
          ? wikiRaw.map((item) => ({ ...item, source: 'wiki' as const }))
          : [];
        const glossaryCards: BlinkCard[] = Array.isArray(glossaryRaw)
          ? glossaryRaw.map((item) => ({ ...item, source: 'glossary' as const }))
          : [];
        const combined = [...wikiCards, ...glossaryCards];
        if (combined.length > 0) {
          deckRef.current = shuffleArray(combined);
          deckIdxRef.current = 0;
          preloadNextImages(0);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [preloadNextImages]);

  const nextFromDeck = useCallback((): BlinkCard => {
    let deck = deckRef.current;
    if (deck.length === 0) return STARTER_CARDS[0];
    if (deckIdxRef.current >= deck.length) {
      deck = shuffleArray(deck);
      deckRef.current = deck;
      deckIdxRef.current = 0;
    }
    const card = deck[deckIdxRef.current];
    deckIdxRef.current += 1;
    preloadNextImages(deckIdxRef.current);
    return card;
  }, [preloadNextImages]);

  const advanceCard = useCallback(
    (countBlink: boolean) => {
      if (countBlink) {
        blinkTimesRef.current.push(performance.now());
      }

      if (posRef.current < historyRef.current.length - 1) {
        const nextPos = posRef.current + 1;
        posRef.current = nextPos;
        setPos(nextPos);
        setBlinks((b) => b + 1);
        return;
      }

      const card = nextFromDeck();
      const updated = [...historyRef.current, card];
      if (updated.length > 50) updated.shift();
      const newPos = updated.length - 1;
      historyRef.current = updated;
      posRef.current = newPos;
      setHistory(updated);
      setPos(newPos);
      setBlinks((b) => b + 1);
    },
    [nextFromDeck],
  );

  const goBackCard = useCallback(() => {
    if (posRef.current > 0) {
      const prevPos = posRef.current - 1;
      posRef.current = prevPos;
      setPos(prevPos);
    }
  }, []);

  const advanceRef = useRef(advanceCard);
  const goBackRef = useRef(goBackCard);
  useEffect(() => {
    advanceRef.current = advanceCard;
    goBackRef.current = goBackCard;
  }, [advanceCard, goBackCard]);

  // Blink-rate meter updated every 5s after 30s of camera tracking
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!camStartRef.current) return;
      const now = performance.now();
      while (blinkTimesRef.current.length && blinkTimesRef.current[0] < now - 60000) {
        blinkTimesRef.current.shift();
      }
      const elapsed = now - camStartRef.current;
      if (elapsed < 30000) return;
      const rate = Math.round((blinkTimesRef.current.length * 60000) / Math.min(elapsed, 60000));
      setBlinkRate(rate);
    }, 5000);
    return () => window.clearInterval(id);
  }, []);

  // Cleanup camera and FaceLandmarker on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      try {
        landmarkerRef.current?.close?.();
      } catch {}
    };
  }, []);

  const watchLoop = useCallback(() => {
    if (!isMountedRef.current) return;
    const cam = videoRef.current;
    const landmarker = landmarkerRef.current;

    if (cam && cam.paused && streamRef.current) {
      void cam.play().catch(() => {});
    }

    if (
      cam &&
      landmarker &&
      !document.hidden &&
      cam.readyState >= 2 &&
      cam.currentTime !== lastFrameTimeRef.current &&
      cam.videoWidth > 0
    ) {
      lastFrameTimeRef.current = cam.currentTime;
      const now = performance.now();
      const ts = Math.max(lastDetectTsRef.current + 1, Math.floor(now));
      lastDetectTsRef.current = ts;
      try {
        const result = landmarker.detectForVideo(cam, ts);
        const shapes = result?.faceBlendshapes?.[0]?.categories;
        const landmarks = result?.faceLandmarks?.[0];

        if (shapes) {
          missingFramesRef.current = 0;

          let faceHeight = 1;
          const isPortraitCam = cam.videoHeight > cam.videoWidth;
          const minFaceHeight = isPortraitCam ? FACE_TOO_FAR_PORTRAIT_HEIGHT : FACE_TOO_FAR_MIN_HEIGHT;
          const recoverFaceHeight = minFaceHeight + 0.03;
          if (landmarks && landmarks.length > 0) {
            let minY = 1;
            let maxY = 0;
            for (const pt of landmarks) {
              if (pt.y < minY) minY = pt.y;
              if (pt.y > maxY) maxY = pt.y;
            }
            faceHeight = maxY - minY;

            if (faceHeight < minFaceHeight) {
              farFramesRef.current += 1;
              if (farFramesRef.current >= FAR_FRAMES_THRESHOLD && distanceIssueRef.current !== 'too-far') {
                distanceIssueRef.current = 'too-far';
                setDistanceIssue('too-far');
              }
            } else if (faceHeight >= recoverFaceHeight) {
              farFramesRef.current = 0;
              if (distanceIssueRef.current !== 'none') {
                distanceIssueRef.current = 'none';
                setDistanceIssue('none');
              }
            }
          } else if (distanceIssueRef.current === 'no-face') {
            distanceIssueRef.current = 'none';
            setDistanceIssue('none');
          }

          let left = 0;
          let right = 0;
          for (const c of shapes) {
            if (c.categoryName === 'eyeBlinkLeft') left = c.score;
            if (c.categoryName === 'eyeBlinkRight') right = c.score;
          }

          const avgBlink = (left + right) / 2;
          const baseline = blinkBaselineRef.current;
          const closeThresh = Math.min(0.62, Math.max(BLINK_CLOSE_MIN, baseline + BLINK_CLOSE_DELTA));
          const openThresh = Math.min(0.48, baseline + BLINK_OPEN_DELTA);

          if (!eyesClosedRef.current) {
            if (avgBlink > closeThresh && Math.abs(left - right) < BLINK_SYMMETRY_MAX_DIFF) {
              eyesClosedRef.current = true;
              winkFramesRef.current = 0;
            } else if (avgBlink < baseline + BLINK_OPEN_DELTA) {
              // Adapt open-eye baseline so downward phone gaze doesn't mask blinks
              const nextBase = baseline * 0.9 + avgBlink * 0.1;
              blinkBaselineRef.current = Math.min(0.35, Math.max(0.04, nextBase));
            }
          } else if (avgBlink < openThresh) {
            eyesClosedRef.current = false;
            if (now - lastActionRef.current > REFRACTORY_MS) {
              lastActionRef.current = now;
              advanceRef.current(true);
            }
          }

          if (!eyesClosedRef.current) {
            const winkWeakThresh = Math.min(0.32, blinkBaselineRef.current + WINK_WEAK_DELTA);
            if (left > WINK_STRONG && right < winkWeakThresh) {
              winkFramesRef.current += 1;
              if (winkFramesRef.current === WINK_HOLD && now - lastActionRef.current > REFRACTORY_MS) {
                lastActionRef.current = now;
                goBackRef.current();
              }
            } else {
              winkFramesRef.current = 0;
            }
          }

          if (showDebugRef.current) {
            const state = eyesClosedRef.current
              ? 'CLOSED'
              : winkFramesRef.current >= WINK_HOLD
                ? 'WINK'
                : distanceIssueRef.current === 'too-far'
                  ? 'TOO FAR'
                  : 'open';
            setDebugText(
              `L ${left.toFixed(2)}  R ${right.toFixed(2)}  base ${blinkBaselineRef.current.toFixed(2)}  ${state}`,
            );
          }
        } else {
          farFramesRef.current = 0;
          // Give camera ~2s initial warmup before warning about missing face
          if (now - camStartRef.current > 2000) {
            missingFramesRef.current += 1;
            if (missingFramesRef.current >= MISSING_FRAMES_THRESHOLD && distanceIssueRef.current !== 'no-face') {
              distanceIssueRef.current = 'no-face';
              setDistanceIssue('no-face');
            }
          }
          if (showDebugRef.current) {
            setDebugText('no face');
          }
        }
      } catch {
        // Ignore transient frame errors during camera warmup
      }
    }

    rafRef.current = requestAnimationFrame(watchLoop);
  }, []);

  const startCamera = useCallback(async () => {
    if (startingCamRef.current || camStatus === 'active') return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamStatus('off');
      setCamNote('Camera unavailable in this browser. Spacebar or tap still flips cards.');
      return;
    }
    startingCamRef.current = true;
    setCamStatus('loading');
    setCamNote(null);

    let stream: MediaStream | null = null;
    try {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'user' }, width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
      } catch (firstErr) {
        const errName = firstErr instanceof Error ? firstErr.name : '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          throw firstErr;
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
    } catch (camErr) {
      const errName = camErr instanceof Error ? camErr.name : '';
      setCamStatus('off');
      setCamNote(
        errName === 'NotAllowedError' || errName === 'PermissionDeniedError'
          ? 'Camera permission was blocked. Allow camera in browser settings or tap to read.'
          : `Could not access camera (${errName || 'error'}). Tap or press Space to read.`,
      );
      startingCamRef.current = false;
      return;
    }

    try {
      if (!isMountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.muted = true;
        video.defaultMuted = true;
        video.playsInline = true;
        video.setAttribute('playsinline', '');
        video.setAttribute('muted', '');
        video.srcObject = stream;
        await new Promise<void>((resolve) => {
          if (video.readyState >= 1) {
            resolve();
            return;
          }
          const onMeta = () => resolve();
          video.addEventListener('loadedmetadata', onMeta, { once: true });
          window.setTimeout(resolve, 1000);
        });
        try {
          await video.play();
        } catch {
          // WebKit autoPlay or gesture timing may reject play() even while live stream attaches cleanly
        }
      }

      const landmarker = await getLandmarker();
      if (!isMountedRef.current) {
        landmarker.close();
        return;
      }

      landmarkerRef.current = landmarker;
      camStartRef.current = performance.now();
      setCamStatus('active');
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(watchLoop);
    } catch (modelErr) {
      stream.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      landmarkerPromiseRef.current = null;
      setCamStatus('off');
      const msg = modelErr instanceof Error ? modelErr.message : 'failed to start';
      setCamNote(`Eye tracking failed to start (${msg}). Tap or press Space to read.`);
    } finally {
      startingCamRef.current = false;
    }
  }, [camStatus, getLandmarker, watchLoop]);

  const handleStart = useCallback(
    (withCamera: boolean) => {
      setStarted(true);
      if (posRef.current < 0) {
        advanceCard(false);
      }
      if (withCamera) {
        void startCamera();
      } else {
        setCamStatus('off');
      }
    },
    [advanceCard, startCamera],
  );

  // Keyboard navigation: Space advances card, Left Arrow goes back, 'd' toggles debug
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && startedRef.current) {
        e.preventDefault();
        advanceRef.current(false);
      } else if (e.key === 'ArrowRight' && startedRef.current) {
        e.preventDefault();
        advanceRef.current(false);
      } else if (e.key === 'ArrowLeft' && startedRef.current) {
        e.preventDefault();
        goBackRef.current();
      } else if (e.key.toLowerCase() === 'd') {
        setShowDebug((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentCard = pos >= 0 ? history[pos] : null;
  const showImage = Boolean(currentCard?.thumbnail && !failedImgs[currentCard.id]);

  return (
    <div className="h-dvh w-full overflow-hidden flex flex-col bg-background text-foreground">
      <Header />

      <main id="main" className="flex-1 min-h-0 overflow-hidden flex flex-col">
        {!started ? (
          <div className="content-width flex-1 min-h-0 flex items-center justify-center">
            <div className="w-full max-w-xl mx-auto space-y-6">
              <p className="text-xl sm:text-2xl md:text-[1.75rem] font-medium tracking-tight text-foreground leading-snug">
                This page changes every time you blink. It needs your camera to see that. Video runs locally in your browser and never leaves your machine.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  size="lg"
                  onClick={() => handleStart(true)}
                  className="bg-black text-white hover:bg-zinc-800"
                >
                  <Eye className="h-4 w-4" />
                  Allow camera
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  onClick={() => handleStart(false)}
                >
                  Use Spacebar / Tap
                </Button>
              </div>

              <p className="text-xs text-muted-foreground">
                inspired by{' '}
                <a
                  href="https://blinkipedia.pankajtanwar.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-foreground transition-colors"
                >
                  blinkipedia
                </a>
              </p>
            </div>
          </div>
        ) : (
          <div className="content-width flex-1 min-h-0 flex flex-col justify-between py-3 sm:py-4">
            {/* Center single-viewport card: utilizes available viewport height without scroll */}
            <div className="flex-1 min-h-0 flex items-center justify-center py-2 sm:py-4 overflow-hidden">
              <article
                onClick={(e) => {
                  const target = e.target as HTMLElement;
                  if (target.closest('a, button')) return;
                  if (window.getSelection()?.toString()) return;
                  advanceCard(false);
                }}
                className="w-full max-w-2xl max-h-full cursor-pointer select-text py-2 flex flex-col gap-3 sm:gap-4 overflow-hidden"
              >
                {currentCard && (
                  <>
                    {showImage && (
                      <div className="shrink-0 w-full h-[clamp(160px,36dvh,320px)] flex items-center justify-center overflow-hidden">
                        <img
                          key={currentCard.id}
                          src={currentCard.thumbnail ?? ''}
                          alt={currentCard.title}
                          referrerPolicy="no-referrer"
                          loading="eager"
                          decoding="async"
                          onError={() =>
                            setFailedImgs((prev) =>
                              prev[currentCard.id] ? prev : { ...prev, [currentCard.id]: true },
                            )
                          }
                          className="max-h-full max-w-full w-auto h-auto object-contain rounded"
                        />
                      </div>
                    )}

                    <h1 className="shrink-0 font-semibold tracking-tight text-[clamp(1.3rem,1.05rem+1.25vw,1.95rem)] leading-tight line-clamp-2">
                      {currentCard.title}
                    </h1>

                    <p className="text-[clamp(0.875rem,0.82rem+0.25vw,1.0625rem)] leading-relaxed text-muted-foreground">
                      {currentCard.extract}
                    </p>

                    <div className="shrink-0 w-full flex items-center justify-between gap-3 pt-1 text-xs">
                      {currentCard.source === 'wiki' ? (
                        <a
                          href={currentCard.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline underline-offset-4"
                        >
                          Read more
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <Link
                          href={currentCard.url}
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline underline-offset-4"
                        >
                          Read more
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      )}

                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            goBackCard();
                          }}
                          disabled={pos <= 0}
                          aria-label="Previous card"
                          className="h-7 px-2.5 text-xs"
                        >
                          <ArrowLeft className="h-3 w-3" />
                          <span className="hidden sm:inline">Prev</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            advanceCard(false);
                          }}
                          aria-label="Next card"
                          className="h-7 px-2.5 text-xs"
                        >
                          <span className="hidden sm:inline">Next</span>
                          <ArrowRight className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </>
                )}

                {camNote && (
                  <p className="shrink-0 text-xs text-muted-foreground">{camNote}</p>
                )}
              </article>
            </div>

            {/* Bottom compact status HUD (never wraps tall, zero footer overflow) */}
            <footer className="shrink-0 w-full max-w-2xl mx-auto flex items-center justify-between gap-2 pt-2 border-t border-border/50 text-xs text-muted-foreground">
              <div className="flex items-center gap-2 min-w-0 truncate">
                <span
                  className={`shrink-0 h-2 w-2 rounded-full ${
                    camStatus === 'active'
                      ? distanceIssue === 'none'
                        ? 'bg-emerald-600 animate-pulse'
                        : 'bg-amber-500 animate-pulse'
                      : camStatus === 'loading'
                        ? 'bg-amber-500 animate-pulse'
                        : 'bg-zinc-400'
                  }`}
                  title={
                    camStatus === 'active'
                      ? 'Eye tracking active'
                      : camStatus === 'loading'
                        ? 'Loading eye tracking model'
                        : 'Keyboard mode'
                  }
                />
                <span className="truncate">
                  blinks: {blinks} ·{' '}
                  {blinkRate !== null ? (
                    `~${blinkRate}/min (avg ~17)`
                  ) : (
                    <>
                      <span className="hidden sm:inline">blink to change · or press space</span>
                      <span className="sm:hidden">blink or tap to change</span>
                    </>
                  )}
                </span>
              </div>

              <div className="shrink-0 flex items-center gap-2">
                {camStatus === 'active' && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setShowCam((v) => !v);
                    }}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                    title="Toggle camera preview"
                  >
                    {showCam ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    <span className="hidden sm:inline">{showCam ? 'hide cam' : 'show cam'}</span>
                  </button>
                )}
                {camStatus === 'off' && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      void startCamera();
                    }}
                    className="hover:text-foreground underline underline-offset-2"
                  >
                    enable cam
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setTipsOpen((v) => !v);
                  }}
                  aria-expanded={tipsOpen}
                  className="hover:text-foreground underline underline-offset-2"
                >
                  tips
                </button>
              </div>
            </footer>
          </div>
        )}
      </main>

      {camStatus === 'active' && distanceIssue !== 'none' && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-12 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-2rem)] text-center rounded-lg border border-amber-500/40 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 shadow-sm dark:bg-amber-950/90 dark:text-amber-200 pointer-events-none"
        >
          {distanceIssue === 'too-far'
            ? 'Move closer to the camera so blinks register reliably.'
            : 'No face detected. Face the camera or move closer.'}
        </div>
      )}

      {/* Non-scrolling floating tips card (never alters page height) */}
      {tipsOpen && (
        <div
          ref={tipsRef}
          role="region"
          aria-label="Controls and privacy"
          className="fixed bottom-12 right-3 z-40 w-72 rounded-lg border border-border bg-background/95 backdrop-blur p-3 text-xs text-muted-foreground shadow-lg space-y-1.5"
        >
          <div className="flex items-center justify-between font-medium text-foreground">
            <span>Controls &amp; Privacy</span>
            <button
              type="button"
              onClick={() => setTipsOpen(false)}
              className="text-muted-foreground hover:text-foreground"
            >
              close
            </button>
          </div>
          <p>Blink both eyes, press Space, or tap the card to advance.</p>
          <p>Wink your left eye briefly or press Prev to go back.</p>
          <div className="flex items-center justify-between pt-0.5">
            <span>Video stays in your browser.</span>
            <button
              type="button"
              onClick={() => setShowDebug((v) => !v)}
              className="underline underline-offset-2 hover:text-foreground"
            >
              {showDebug ? 'hide debug' : 'debug'}
            </button>
          </div>
        </div>
      )}

      {/* Corner webcam preview: clear of centered card links on mobile and desktop */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className={`fixed top-16 right-3 w-20 sm:w-24 lg:top-auto lg:right-auto lg:left-4 lg:bottom-4 lg:w-28 aspect-[4/3] rounded-md border border-border bg-black object-cover -scale-x-100 shadow-sm pointer-events-none z-20 transition-opacity ${
          camStatus === 'active'
            ? showCam
              ? 'opacity-90'
              : 'opacity-[0.01]'
            : 'opacity-0 pointer-events-none'
        }`}
      />

      {showDebug && (
        <div className="fixed top-16 left-3 lg:left-auto lg:right-3 z-30 rounded border border-border bg-background/90 px-2 py-1 font-mono text-[11px] text-muted-foreground">
          {debugText || 'waiting for camera...'}
        </div>
      )}
    </div>
  );
}
