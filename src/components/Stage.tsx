import { useCallback, useEffect, useRef, useState } from "react";
import { assetUrl, go, hrefFor } from "../router";
import { acousticEngine } from "../three/acousticEngine";
import {
  mountAcousticWave,
  mountEqualizer,
  mountStage,
  type StageHandle,
  type StageMode,
} from "../three/stage";

export type { StageMode };

export const STAGE_CHAPTERS: {
  id: StageMode;
  num: string;
  short: string;
  title: string;
  caption: string;
  href: string;
  cta: string;
}[] = [
  {
    id: "ensemble",
    num: "01",
    short: "Atelier",
    title: "Complete Listening & Cinema Suite",
    caption: "Paired floorstanders, reference amplification, analog playback and cinema acoustics in sync.",
    href: "/our-services/",
    cta: "Our Services",
  },
  {
    id: "speaker",
    num: "02",
    short: "Speakers",
    title: "Reference Floorstanding Loudspeakers",
    caption: "Walnut-veneer cabinets, recessed 3-way drivers and brass-spiked isolation plinths.",
    href: "/product-category/speakers/",
    cta: "View Speakers",
  },
  {
    id: "amplifier",
    num: "03",
    short: "Amplifiers",
    title: "Integrated & AV Amplification",
    caption: "Brushed anodized chassis, warm-lit twin VU meters and clean headroom for every room.",
    href: "/product-category/amplifiers/",
    cta: "View Amplifiers",
  },
  {
    id: "accessories",
    num: "04",
    short: "Accessories",
    title: "Interconnects, Cables & Isolation",
    caption: "Braided speaker cables, balanced 3-pin XLR leads, isolation feet and precision control.",
    href: "/product-category/accessories/",
    cta: "View Accessories",
  },
];

const CHAPTER_DURATION_MS = 7500;

export function useAcousticState() {
  const [state, setState] = useState(() => acousticEngine.getState());
  useEffect(() => acousticEngine.subscribe(setState), []);
  return state;
}

export function SoundStage({
  mode = "ensemble",
  className = "",
  onUserInteract,
  handleRef,
}: {
  mode?: StageMode;
  className?: string;
  onUserInteract?: () => void;
  handleRef?: React.MutableRefObject<StageHandle | null>;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const api = useRef<StageHandle | null>(null);
  const interactRef = useRef(onUserInteract);
  interactRef.current = onUserInteract;
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const onLost = (e: Event) => {
      e.preventDefault();
      setFailed(true);
    };
    canvas.addEventListener("webglcontextlost", onLost);
    try {
      const handle = mountStage(canvas, {
        initialMode: mode,
        onUserInteract: () => interactRef.current?.(),
        onReady: () => setReady(true),
      });
      api.current = handle;
      if (handleRef) handleRef.current = handle;
    } catch {
      setFailed(true);
    }
    return () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      api.current?.destroy();
      api.current = null;
      if (handleRef) handleRef.current = null;
    };
    // mount once; mode updates smoothly through the next effect
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    api.current?.setMode(mode);
  }, [mode]);

  if (failed) {
    return (
      <img
        src={assetUrl("/images/hero-cinema.jpg")}
        alt="Soundville private home cinema and listening room"
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  return (
    <>
      <img
        src={assetUrl("/images/hero-cinema.jpg")}
        alt=""
        aria-hidden
        className={`pointer-events-none h-full w-full object-cover transition-opacity duration-700 ${
          ready ? "opacity-0" : "opacity-60"
        } ${className}`}
      />
      <canvas
        ref={ref}
        className={`block h-full w-full cursor-grab touch-pan-y transition-opacity duration-700 active:cursor-grabbing ${
          ready ? "opacity-100" : "opacity-0"
        } ${className}`}
        aria-label="Interactive 3D Soundville listening room with synchronized speakers, amplifier, turntable and accessories"
      />
    </>
  );
}

/**
 * Architecturally framed, non-overlapping 3D showcase with a synchronized
 * chapter tour, progress hairline, play/pause, optional ambient audio toggle,
 * and reset-angle control.
 */
export function SoundStageShowcase({
  mode: controlledMode,
  onModeChange,
  autoTour = false,
  variant = "home",
  className = "",
}: {
  mode?: StageMode;
  onModeChange?: (mode: StageMode) => void;
  autoTour?: boolean;
  variant?: "home" | "catalog";
  className?: string;
}) {
  const [internalMode, setInternalMode] = useState<StageMode>(controlledMode || "ensemble");
  const mode = controlledMode ?? internalMode;
  const [tourActive, setTourActive] = useState(autoTour);
  const [orbitTouched, setOrbitTouched] = useState(false);
  const { playing, soundOn } = useAcousticState();
  const stageRef = useRef<StageHandle | null>(null);
  const elapsedRef = useRef(0);
  const barRefs = useRef<Partial<Record<StageMode, HTMLSpanElement | null>>>({});

  const syncBars = useCallback(
    (activeMode: StageMode, frac: number, isTouring: boolean) => {
      for (const ch of STAGE_CHAPTERS) {
        const el = barRefs.current[ch.id];
        if (!el) continue;
        if (ch.id === activeMode) {
          el.style.transform = `scaleX(${isTouring ? Math.max(0, Math.min(1, frac)).toFixed(4) : "1"})`;
        } else {
          el.style.transform = "scaleX(0)";
        }
      }
    },
    [],
  );

  const selectMode = useCallback(
    (next: StageMode, fromUser = true) => {
      if (controlledMode === undefined) setInternalMode(next);
      onModeChange?.(next);
      elapsedRef.current = 0;
      setOrbitTouched(false);
      const nextTour = fromUser ? false : tourActive;
      if (fromUser) setTourActive(false);
      syncBars(next, 0, autoTour && nextTour);
    },
    [controlledMode, onModeChange, tourActive, autoTour, syncBars],
  );

  useEffect(() => {
    setOrbitTouched(false);
    elapsedRef.current = 0;
    syncBars(mode, 0, autoTour && tourActive);
  }, [mode, autoTour, tourActive, syncBars]);

  // Synchronized chapter auto-tour (GPU-composited scaleX, zero 60fps React re-renders)
  useEffect(() => {
    if (!autoTour || !tourActive || !playing) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(now - last, 100);
      last = now;
      if (!document.hidden) {
        elapsedRef.current += dt;
        if (elapsedRef.current >= CHAPTER_DURATION_MS) {
          elapsedRef.current = 0;
          const idx = STAGE_CHAPTERS.findIndex((c) => c.id === mode);
          const next = STAGE_CHAPTERS[(idx + 1) % STAGE_CHAPTERS.length].id;
          selectMode(next, false);
          return;
        }
        syncBars(mode, elapsedRef.current / CHAPTER_DURATION_MS, true);
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [autoTour, tourActive, playing, mode, selectMode, syncBars]);

  const active = STAGE_CHAPTERS.find((c) => c.id === mode) || STAGE_CHAPTERS[0];
  const isHome = variant === "home";

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-[4px] bg-[#14110e] text-paper ${
        isHome
          ? "border border-ink/15 shadow-[0_24px_64px_rgba(23,20,16,0.14)]"
          : "border border-white/12 shadow-[0_24px_64px_rgba(0,0,0,0.45)]"
      } ${className}`}
    >
      {/* Unobstructed 3D Viewport */}
      <div
        className={`relative w-full flex-1 overflow-hidden bg-[#14110e] ${
          isHome
            ? "aspect-[16/11] min-h-[290px] sm:min-h-[380px] lg:aspect-auto lg:min-h-[430px]"
            : "aspect-[16/11] min-h-[280px] sm:min-h-[360px] lg:aspect-auto lg:min-h-[400px]"
        }`}
      >
        <SoundStage
          mode={mode}
          handleRef={stageRef}
          className="absolute inset-0"
          onUserInteract={() => {
            setOrbitTouched(true);
            setTourActive(false);
          }}
        />
        {/* Subtle top/bottom edge vignette keeping the subject bright and framed */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(20,17,14,0.48)_0%,transparent_20%,transparent_84%,rgba(20,17,14,0.45)_100%)]"
        />

        {/* Whisper-thin top HUD — sits in upper ceiling margin, never over hardware */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 px-3.5 py-3 sm:px-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#14110e]/65 px-3 py-1 text-[0.62rem] uppercase tracking-[0.18em] text-paper/85 backdrop-blur-md">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                playing ? "bg-brass-soft animate-pulse" : "bg-paper/40"
              }`}
            />
            <span className="text-brass-soft">{active.num} / 04</span>
            <span className="hidden text-paper/35 sm:inline">·</span>
            <span className="hidden sm:inline">{active.short}</span>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            {orbitTouched && (
              <button
                type="button"
                onClick={() => {
                  stageRef.current?.resetView();
                  setOrbitTouched(false);
                }}
                className="cursor-pointer rounded-full border border-white/15 bg-[#14110e]/70 px-2.5 py-1 text-[0.62rem] uppercase tracking-[0.14em] text-paper/80 backdrop-blur-md transition hover:border-brass-soft hover:text-paper"
                title="Reset camera angle"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={() => void acousticEngine.toggleSound()}
              aria-pressed={soundOn}
              aria-label={soundOn ? "Mute ambient audio" : "Enable ambient demo audio"}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.62rem] uppercase tracking-[0.14em] backdrop-blur-md transition ${
                soundOn
                  ? "border-brass-soft bg-brass/85 text-white"
                  : "border-white/15 bg-[#14110e]/70 text-paper/80 hover:border-brass-soft hover:text-paper"
              }`}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden>
                <path d="M11 5 6 9H3v6h3l5 4V5Z" strokeLinejoin="round" />
                {soundOn ? (
                  <>
                    <path d="M15.5 8.5a5 5 0 0 1 0 7" strokeLinecap="round" />
                    <path d="M18.8 5.5a9.2 9.2 0 0 1 0 13" strokeLinecap="round" />
                  </>
                ) : (
                  <path d="m21 9-5 6m0-6 5 6" strokeLinecap="round" />
                )}
              </svg>
              <span className="hidden sm:inline">{soundOn ? "Sound On" : "Listen"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!playing) {
                  acousticEngine.setPlaying(true);
                  if (autoTour) setTourActive(true);
                } else {
                  acousticEngine.setPlaying(false);
                }
              }}
              aria-pressed={!playing}
              aria-label={playing ? "Pause animation" : "Play animation"}
              className="inline-flex h-[26px] w-[26px] cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[#14110e]/70 text-paper/85 backdrop-blur-md transition hover:border-brass-soft hover:text-paper"
              title={playing ? "Pause animation" : "Play animation"}
            >
              {playing ? (
                <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor" aria-hidden>
                  <rect x="2" y="1.5" width="2.8" height="9" rx="0.6" />
                  <rect x="7.2" y="1.5" width="2.8" height="9" rx="0.6" />
                </svg>
              ) : (
                <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor" aria-hidden>
                  <path d="M3 1.6 10.2 6 3 10.4V1.6Z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Synchronized Chapter Dock — flush below the canvas so nothing covers the 3D scene */}
      <div className="border-t border-white/10 bg-[#181410]">
        <div className="grid grid-cols-4 divide-x divide-white/8" role="tablist" aria-label="3D stage views">
          {STAGE_CHAPTERS.map((ch) => {
            const isActive = ch.id === mode;
            const isTouring = isActive && autoTour && tourActive;
            return (
              <button
                key={ch.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => selectMode(ch.id, true)}
                className={`relative flex cursor-pointer items-center justify-center gap-1.5 px-2 py-3 text-center text-[0.66rem] uppercase tracking-[0.14em] transition sm:px-3 sm:text-[0.7rem] ${
                  isActive
                    ? "bg-white/[0.04] font-medium text-paper"
                    : "text-paper/55 hover:bg-white/[0.025] hover:text-paper/85"
                }`}
              >
                <span
                  ref={(el) => {
                    barRefs.current[ch.id] = el;
                  }}
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-[2px] origin-left bg-brass-soft"
                  style={{
                    transform: isActive
                      ? isTouring
                        ? `scaleX(${Math.min(1, elapsedRef.current / CHAPTER_DURATION_MS).toFixed(4)})`
                        : "scaleX(1)"
                      : "scaleX(0)",
                    transition: isTouring ? "none" : "transform 350ms ease",
                  }}
                />
                <span className={`hidden font-serif sm:inline ${isActive ? "text-brass-soft" : "text-paper/35"}`}>
                  {ch.num}
                </span>
                <span className="truncate">{ch.short}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 px-4 py-3.5 sm:px-5">
          <div className="min-w-0 flex-1">
            <p className="truncate font-serif text-base text-paper sm:text-lg">{active.title}</p>
            <p className="mt-0.5 truncate text-xs text-paper/60">{active.caption}</p>
          </div>
          {isHome ? (
            <div className="flex shrink-0 items-center gap-3">
              {autoTour && !tourActive && playing && (
                <button
                  type="button"
                  onClick={() => setTourActive(true)}
                  className="hidden cursor-pointer text-[0.64rem] uppercase tracking-[0.15em] text-paper/50 transition hover:text-brass-soft sm:inline"
                >
                  Auto-tour
                </button>
              )}
              <a
                href={hrefFor(active.href)}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  go(active.href);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-brass-soft/45 px-3.5 py-1.5 text-[0.66rem] font-medium uppercase tracking-[0.14em] text-brass-soft no-underline transition hover:border-brass-soft hover:bg-brass-soft hover:text-ink"
              >
                {active.cta} →
              </a>
            </div>
          ) : (
            <span className="hidden shrink-0 text-[0.62rem] uppercase tracking-[0.18em] text-paper/45 sm:inline">
              Drag to orbit
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Grid-aligned, non-overlapping acoustic spectrum strip below the header,
 * synchronized to the exact same `acousticEngine` as the 3D stage.
 */
export function EqualizerBar() {
  const ref = useRef<HTMLCanvasElement>(null);
  const { playing } = useAcousticState();

  useEffect(() => {
    if (!ref.current) return;
    return mountEqualizer(ref.current);
  }, []);

  return (
    <div className="border-b border-white/10 bg-[#14110e] text-paper">
      <div className="mx-auto flex h-9 max-w-[1400px] items-center justify-between gap-4 px-5 sm:gap-8 sm:px-8">
        <div className="flex shrink-0 items-center gap-2 text-[0.62rem] uppercase tracking-[0.22em] text-brass-soft">
          <span
            aria-hidden
            className={`h-1.5 w-1.5 rounded-full ${playing ? "bg-brass-soft" : "bg-paper/35"}`}
          />
          <span>Hi-Fi · Cinema · Smart Audio</span>
        </div>

        <div className="relative h-full min-w-[90px] flex-1 max-w-xl" aria-hidden>
          <canvas ref={ref} className="block h-full w-full" />
        </div>

        <span className="hidden shrink-0 text-[0.62rem] uppercase tracking-[0.22em] text-paper/55 md:inline">
          Speakers · Amplifiers · Accessories
        </span>
      </div>
    </div>
  );
}

/**
 * Synchronized warm champagne-brass harmonic wave band for the Home page
 * "Reference Acoustics" section (matches live soundville.in copy & order).
 */
export function AcousticWaveBand() {
  const ref = useRef<HTMLCanvasElement>(null);
  const { playing, soundOn } = useAcousticState();

  useEffect(() => {
    if (!ref.current) return;
    return mountAcousticWave(ref.current);
  }, []);

  return (
    <section className="relative overflow-hidden border-b border-white/10 bg-[#14110e] text-paper">
      <canvas
        ref={ref}
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(20,17,14,0.22)_0%,rgba(20,17,14,0.78)_100%)]"
      />
      <div className="relative mx-auto flex max-w-[1400px] flex-col items-center px-5 py-20 text-center sm:px-8 sm:py-24">
        <p className="kicker text-brass-soft">Reference Acoustics</p>
        <h2 className="mt-4 max-w-3xl font-serif text-4xl leading-[1.06] tracking-tight text-paper sm:text-5xl lg:text-6xl">
          Hear every detail, exactly as <em className="font-normal italic text-brass-soft">Intended</em>
        </h2>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-paper/72">
          From a single whisper to a full orchestral swell — engineered for absolute fidelity in
          your space.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-[0.66rem] uppercase tracking-[0.2em] text-paper/50">
          <span>20 Hz — 20 kHz</span>
          <span aria-hidden className="text-brass-soft/50">·</span>
          <span>Synchronized Acoustic Curve</span>
          <span aria-hidden className="text-brass-soft/50">·</span>
          <button
            type="button"
            onClick={() => void acousticEngine.toggleSound()}
            className="cursor-pointer text-brass-soft underline-offset-4 transition hover:text-paper hover:underline"
          >
            {soundOn && playing ? "Mute Ambient Score" : "Preview Ambient Score"}
          </button>
        </div>
      </div>
    </section>
  );
}
