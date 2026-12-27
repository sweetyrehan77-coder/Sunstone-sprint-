import { useEffect, useRef, useState } from 'react';
import {
  Coins,
  Home,
  Magnet,
  Pause,
  Play,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { TempleRunnerEngine } from './game/engine';
import {
  ACCENT_SWATCHES,
  CHARACTER_PRESETS,
  CharacterId,
  HudSnapshot,
  PowerUpType,
  loadRecords,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  score: 0,
  distance: 0,
  coins: 0,
  multiplier: 1,
  streak: 0,
  speed: 16,
  bestScore: 0,
  bestDistance: 0,
  totalCoins: 0,
  isNewBest: false,
  activePowerUps: [],
  deathReason: '',
  milestoneText: null,
  muted: false,
  sfxVolume: 0.85,
  musicVolume: 0.65,
  webglError: null,
  showHint: false,
};

const POWERUP_META: Record<PowerUpType, { label: string; color: string; bar: string }> = {
  shield: { label: 'Shield', color: 'text-emerald-300', bar: 'bg-emerald-400' },
  magnet: { label: 'Magnet', color: 'text-sky-300', bar: 'bg-sky-400' },
  speed: { label: 'Boost', color: 'text-yellow-300', bar: 'bg-yellow-400' },
  double: { label: '2x Score', color: 'text-orange-300', bar: 'bg-orange-400' },
};

function PowerUpIcon({ type, className }: { type: PowerUpType; className?: string }) {
  if (type === 'shield') return <Shield className={className} />;
  if (type === 'magnet') return <Magnet className={className} />;
  if (type === 'speed') return <Zap className={className} />;
  return <Sparkles className={className} />;
}

function SunstoneCrest() {
  return (
    <svg
      viewBox="0 0 120 68"
      className="h-14 w-auto drop-shadow-[0_4px_14px_rgba(3,45,86,0.55)] sm:h-16"
      aria-hidden="true"
    >
      {/* Flanking temple wing rays */}
      <path
        d="M8 46 L40 34 L34 46 Z M112 46 L80 34 L86 46 Z"
        fill="#0284c7"
        stroke="#082f49"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M20 34 L46 28 L41 37 Z M100 34 L74 28 L79 37 Z"
        fill="#38bdf8"
        stroke="#082f49"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Upper solar rays */}
      <path
        d="M60 4 L66 20 L54 20 Z M36 14 L50 24 L43 29 Z M84 14 L70 24 L77 29 Z"
        fill="#bae6fd"
        stroke="#082f49"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Carved sky-slate pedestal */}
      <path
        d="M34 54 L86 54 L92 62 L28 62 Z"
        fill="#0c4a6e"
        stroke="#082f49"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Central octagonal sky-blue sunstone jewel */}
      <polygon
        points="60,18 76,26 80,42 68,54 52,54 40,42 44,26"
        fill="#0ea5e9"
        stroke="#082f49"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <polygon
        points="60,24 70,30 72,41 64,48 56,48 48,41 50,30"
        fill="#e0f2fe"
        stroke="#0369a1"
        strokeWidth="1.5"
      />
      <circle cx="60" cy="37" r="5" fill="#0284c7" />
      <circle cx="58.5" cy="35.5" r="2" fill="#f0f9ff" />
    </svg>
  );
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<TempleRunnerEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(() => {
    const rec = loadRecords();
    return {
      ...INITIAL_HUD,
      bestScore: rec.bestScore,
      bestDistance: rec.bestDistance,
      totalCoins: rec.totalCoins,
      muted: rec.muted,
      sfxVolume: rec.sfxVolume,
      musicVolume: rec.musicVolume,
    };
  });

  const [showCustomize, setShowCustomize] = useState(false);
  const [showAudioMenu, setShowAudioMenu] = useState(false);
  const [characterId, setCharacterId] = useState<CharacterId>(() => loadRecords().characterId);
  const [accentColor, setAccentColor] = useState<string>(() => loadRecords().accentColor);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new TempleRunnerEngine(el, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    const custom = engine.getCustomization();
    setCharacterId(custom.characterId);
    setAccentColor(custom.accentColor);

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const openCustomize = () => {
    engineRef.current?.playUiClick();
    setShowAudioMenu(false);
    setShowCustomize(true);
    engineRef.current?.setShowcaseMode(true);
  };

  const closeCustomize = () => {
    engineRef.current?.playUiClick();
    setShowCustomize(false);
    engineRef.current?.setShowcaseMode(false);
  };

  const handleSelectCharacter = (id: CharacterId) => {
    setCharacterId(id);
    const nextAccent = engineRef.current?.setCharacter(id, true);
    if (nextAccent) setAccentColor(nextAccent);
  };

  const handleSelectAccent = (hex: string) => {
    setAccentColor(hex);
    engineRef.current?.setAccentColor(hex);
  };

  const handleStart = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.currentTarget.blur();
    setShowAudioMenu(false);
    setShowCustomize(false);
    engineRef.current?.setShowcaseMode(false);
    engineRef.current?.startRun();
  };

  const handleGoHome = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.currentTarget.blur();
    engineRef.current?.playUiClick();
    setShowAudioMenu(false);
    setShowCustomize(false);
    engineRef.current?.setShowcaseMode(false);
    engineRef.current?.returnToTitle();
  };

  const handleOpenCharactersFromMenu = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.currentTarget.blur();
    engineRef.current?.playUiClick();
    setShowAudioMenu(false);
    engineRef.current?.returnToTitle();
    setShowCustomize(true);
    engineRef.current?.setShowcaseMode(true);
  };

  const activePreset = CHARACTER_PRESETS.find((c) => c.id === characterId) ?? CHARACTER_PRESETS[0];

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-sky-950 text-sky-50">
      {/* Isolated full-viewport WebGL canvas mount */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Subtle deep sky-blue top gradient scrim for HUD legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-28 bg-gradient-to-b from-sky-950/60 to-transparent"
      />

      {/* WebGL fallback state */}
      {hud.webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-sky-950 p-6">
          <div className="max-w-sm rounded-xl border border-sky-300/25 bg-sky-900/90 p-6 text-center">
            <h1 className="font-display text-2xl font-bold text-sky-50">Sunstone Sprint</h1>
            <p className="mt-3 text-sm text-sky-200">{hud.webglError}</p>
          </div>
        </div>
      )}

      {/* Playing / Paused Top HUD */}
      {(hud.phase === 'playing' || hud.phase === 'paused') && (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between px-5 pt-4 sm:px-7 sm:pt-5">
          {/* Top-left: clean unboxed tabular telemetry */}
          <div className="flex flex-col gap-0.5">
            <div className="font-display text-3xl font-bold leading-none tracking-wide text-white drop-shadow-[0_2px_8px_rgba(7,46,84,0.65)] tabular-nums sm:text-4xl">
              {hud.score.toLocaleString()}
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-sky-50 drop-shadow-[0_1px_5px_rgba(7,46,84,0.75)] tabular-nums sm:text-sm">
              <span>{hud.distance}m</span>
              <span aria-hidden="true" className="text-sky-200/70">·</span>
              <span className="inline-flex items-center gap-1 text-amber-300">
                <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                {hud.coins}
              </span>
              {hud.multiplier > 1 && (
                <>
                  <span aria-hidden="true" className="text-sky-200/70">·</span>
                  <span className="font-semibold text-sky-200">{hud.multiplier}x</span>
                </>
              )}
            </div>
          </div>

          {/* Top-right: active power-ups + utility controls */}
          <div className="pointer-events-auto flex flex-col items-end gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-sky-200/35 bg-sky-950/72 text-sky-50 transition-colors hover:border-sky-300 hover:text-sky-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
              >
                {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                aria-label={hud.phase === 'paused' ? 'Resume game' : 'Pause game'}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-sky-200/35 bg-sky-950/72 text-sky-50 transition-colors hover:border-sky-300 hover:text-sky-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
              >
                {hud.phase === 'paused' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              </button>
            </div>

            {hud.activePowerUps.length > 0 && (
              <div className="flex flex-col items-end gap-1.5">
                {hud.activePowerUps.map((p) => {
                  const meta = POWERUP_META[p.type];
                  const pct = Math.max(0, Math.min(100, (p.remaining / p.duration) * 100));
                  return (
                    <div
                      key={p.type}
                      className="flex w-36 flex-col gap-1 rounded-lg border border-sky-200/25 bg-sky-950/75 px-2.5 py-1.5"
                    >
                      <div className="flex items-center justify-between text-xs font-medium tabular-nums">
                        <span className={`inline-flex items-center gap-1.5 ${meta.color}`}>
                          <PowerUpIcon type={p.type} className="h-3.5 w-3.5" />
                          {meta.label}
                        </span>
                        <span className="text-sky-100/90">{Math.ceil(p.remaining)}s</span>
                      </div>
                      <div className="h-1 w-full overflow-hidden rounded-full bg-sky-900">
                        <div className={`h-full ${meta.bar}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </header>
      )}

      {/* Milestone callout */}
      {hud.phase === 'playing' && hud.milestoneText && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-20 flex justify-center">
          <div className="rounded-lg border border-sky-300/45 bg-sky-950/80 px-4 py-1.5 font-display text-sm font-semibold tracking-wider text-sky-100">
            {hud.milestoneText}
          </div>
        </div>
      )}

      {/* Subtle transient controls hint on first seconds of run */}
      {hud.showHint && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-20 flex justify-center px-4">
          <div className="rounded-lg border border-sky-200/25 bg-sky-950/72 px-4 py-2 text-xs font-medium text-sky-50 sm:text-sm">
            A / D or Swipe to dodge · Space / Up to jump · S / Down to slide
          </div>
        </div>
      )}

      {/* Home Page / Title Screen */}
      {hud.phase === 'title' && !showCustomize && (
        <main className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-9">
          {/* Top-right compact audio control + subtle corner emblem label */}
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-white drop-shadow-[0_2px_6px_rgba(7,46,84,0.85)]">
              <Trophy className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span className="tabular-nums">Best {hud.bestScore.toLocaleString()}</span>
            </div>

            <div className="pointer-events-auto relative flex items-center gap-2">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.playUiClick();
                  setShowAudioMenu((v) => !v);
                }}
                aria-label="Audio settings"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-sky-200/40 bg-sky-950/72 text-sky-50 shadow-md transition-colors hover:border-sky-300 hover:text-sky-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.toggleMute();
                }}
                aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-sky-200/40 bg-sky-950/72 text-sky-50 shadow-md transition-colors hover:border-sky-300 hover:text-sky-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
              >
                {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>

              {showAudioMenu && (
                <div className="absolute right-0 top-12 w-56 rounded-xl border border-sky-200/35 bg-sky-950/92 p-3.5 text-left shadow-2xl">
                  <div className="mb-2.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-sky-200">
                    <span>Sound Mixer</span>
                    <button
                      type="button"
                      onClick={() => setShowAudioMenu(false)}
                      aria-label="Close sound mixer"
                      className="text-sky-300 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="space-y-3 text-xs text-sky-50">
                    <label className="block">
                      <div className="mb-1 flex justify-between tabular-nums">
                        <span>SFX</span>
                        <span className="text-sky-300">{Math.round(hud.sfxVolume * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={hud.sfxVolume}
                        onChange={(e) => engineRef.current?.setSfxVolume(Number(e.target.value))}
                        onPointerUp={() => engineRef.current?.playUiClick()}
                        className="h-1.5 w-full cursor-pointer accent-sky-400"
                      />
                    </label>
                    <label className="block">
                      <div className="mb-1 flex justify-between tabular-nums">
                        <span>Music & Wind</span>
                        <span className="text-sky-300">{Math.round(hud.musicVolume * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={hud.musicVolume}
                        onChange={(e) => engineRef.current?.setMusicVolume(Number(e.target.value))}
                        className="h-1.5 w-full cursor-pointer accent-sky-400"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Upper-mid sculpted crest lockup leaving the sculpted runner unobstructed below */}
          <div className="mb-auto mt-2 flex flex-col items-center text-center sm:mt-4">
            <SunstoneCrest />
            <h1 className="mt-1.5 font-display text-balance text-5xl font-extrabold tracking-wider text-white drop-shadow-[0_4px_16px_rgba(7,46,84,0.75)] sm:text-6xl md:text-7xl">
              Sunstone Sprint
            </h1>

            {/* Primary CTA + Character Showcase */}
            <div className="pointer-events-auto mt-6 flex items-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={handleStart}
                className="inline-flex h-12 items-center gap-2.5 rounded-lg border-2 border-sky-100/80 bg-sky-400 px-9 text-base font-bold tracking-wide text-sky-950 shadow-[0_6px_0_#0369a1,0_12px_28px_rgba(2,132,199,0.48)] transition-transform hover:bg-sky-300 active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap shrink-0"
              >
                <Play className="h-4 w-4 fill-sky-950" aria-hidden="true" />
                Play Now
              </button>
              <button
                type="button"
                onClick={openCustomize}
                className="inline-flex h-12 items-center gap-2 rounded-lg border border-sky-200/45 bg-sky-950/78 px-5 text-sm font-semibold text-sky-50 shadow-lg transition-colors hover:border-sky-300 hover:bg-sky-900/85 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 whitespace-nowrap shrink-0"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                Characters
              </button>
            </div>

            {/* Clean tabular summary strip with deep sky-blue legibility backing */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3 rounded-lg border border-sky-200/30 bg-sky-950/68 px-4 py-1.5 text-xs font-semibold text-sky-50 tabular-nums sm:text-sm">
              <span>Hero: {activePreset.name}</span>
              <span aria-hidden="true" className="text-sky-300/80">·</span>
              <span>Top Run {hud.bestDistance}m</span>
              <span aria-hidden="true" className="text-sky-300/80">·</span>
              <span className="inline-flex items-center gap-1 text-amber-300">
                <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                {hud.totalCoins.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Flat borderless bottom control line */}
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs font-semibold tracking-wide text-white drop-shadow-[0_2px_4px_rgba(3,28,54,0.95)] [text-shadow:0_1px_4px_rgba(3,28,54,0.95)]">
            <span>A / D or Swipe · Dodge</span>
            <span>Space / Up · Jump</span>
            <span>S / Down · Slide</span>
            <span>P · Pause</span>
          </div>
        </main>
      )}

      {/* Character Selection & Customization Bottom Dock (live 3D portrait stays unobstructed above!) */}
      {hud.phase === 'title' && showCustomize && (
        <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4 sm:p-6">
          <div className="flex items-start justify-between">
            <div className="rounded-lg border border-sky-200/30 bg-sky-950/80 px-4 py-2.5">
              <div className="font-display text-lg font-bold tracking-wide text-sky-50">
                {activePreset.name}
              </div>
              <div className="text-xs text-sky-200/90">{activePreset.role} · Drag to rotate</div>
            </div>

            <button
              type="button"
              onClick={closeCustomize}
              aria-label="Close character menu"
              className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-lg border border-sky-200/35 bg-sky-950/80 text-sky-50 transition-colors hover:border-sky-300 hover:text-sky-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="pointer-events-auto mx-auto w-full max-w-3xl rounded-xl border border-sky-200/30 bg-sky-950/88 p-4 shadow-2xl sm:p-5">
            <div className="flex flex-col gap-4">
              {/* 4 Unique Character Cards */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {CHARACTER_PRESETS.map((char) => {
                  const selected = char.id === characterId;
                  return (
                    <button
                      key={char.id}
                      type="button"
                      onClick={() => handleSelectCharacter(char.id)}
                      className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${
                        selected
                          ? 'border-sky-300 bg-sky-500/28 text-white'
                          : 'border-sky-800 bg-sky-900/65 text-sky-100 hover:border-sky-300/60'
                      }`}
                    >
                      <span
                        className="h-8 w-8 shrink-0 rounded-md border border-white/25"
                        style={{ backgroundColor: char.swatchHex }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">{char.name}</div>
                        <div className="truncate text-xs text-sky-200/75">{char.role}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Scarf & Trim Accent Swatches + Start Action */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sky-800/80 pt-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-medium text-sky-100">Scarf color</span>
                  <div className="flex items-center gap-2">
                    {ACCENT_SWATCHES.map((swatch) => {
                      const active = accentColor.toLowerCase() === swatch.hex.toLowerCase();
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          onClick={() => handleSelectAccent(swatch.hex)}
                          aria-label={`Select ${swatch.name} scarf color`}
                          title={swatch.name}
                          className={`h-7 w-7 rounded-full border-2 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-200 ${
                            active ? 'scale-110 border-white' : 'border-sky-800 hover:scale-105'
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={closeCustomize}
                    className="h-10 rounded-lg border border-sky-700 bg-sky-900 px-4 text-sm font-medium text-sky-100 transition-colors hover:border-sky-300/60 whitespace-nowrap shrink-0"
                  >
                    Done
                  </button>
                  <button
                    type="button"
                    onClick={handleStart}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-sky-400 px-5 text-sm font-semibold text-sky-950 transition-colors hover:bg-sky-300 whitespace-nowrap shrink-0"
                  >
                    <Play className="h-3.5 w-3.5 fill-sky-950" aria-hidden="true" />
                    Play as {activePreset.name}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {hud.phase === 'paused' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-sky-950/60 p-4">
          <div className="w-full max-w-xs rounded-xl border border-sky-300/30 bg-sky-950/92 p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white">Paused</h2>
            <div className="mt-2 text-xs text-sky-200 tabular-nums">
              {hud.distance}m · {hud.coins} coins · {hud.score.toLocaleString()} pts
            </div>
            <div className="mt-4 space-y-2.5 rounded-lg border border-sky-800/80 bg-sky-900/50 p-3 text-left text-xs text-sky-100">
              <label className="block">
                <div className="mb-1 flex justify-between tabular-nums">
                  <span>SFX Volume</span>
                  <span className="text-sky-300">{Math.round(hud.sfxVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={hud.sfxVolume}
                  onChange={(e) => engineRef.current?.setSfxVolume(Number(e.target.value))}
                  onPointerUp={() => engineRef.current?.playUiClick()}
                  className="h-1.5 w-full cursor-pointer accent-sky-400"
                />
              </label>
              <label className="block">
                <div className="mb-1 flex justify-between tabular-nums">
                  <span>Music & Wind</span>
                  <span className="text-sky-300">{Math.round(hud.musicVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={hud.musicVolume}
                  onChange={(e) => engineRef.current?.setMusicVolume(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-sky-400"
                />
              </label>
            </div>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-sky-400 text-sm font-semibold text-sky-950 transition-colors hover:bg-sky-300"
              >
                <Play className="h-4 w-4 fill-sky-950" aria-hidden="true" />
                Resume
              </button>
              <button
                type="button"
                onClick={handleStart}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-sky-700 bg-sky-900 text-sm font-medium text-sky-50 transition-colors hover:border-sky-300/60"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Restart
              </button>
              <button
                type="button"
                onClick={handleOpenCharactersFromMenu}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-sky-800 bg-sky-900/65 text-sm font-medium text-sky-100 transition-colors hover:text-white"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                Characters
              </button>
              <button
                type="button"
                onClick={handleGoHome}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-sky-800 bg-sky-900/65 text-sm font-medium text-sky-100 transition-colors hover:text-white"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                Home
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Summary */}
      {hud.phase === 'gameover' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-sky-950/60 p-4">
          <div className="w-full max-w-sm rounded-xl border border-sky-300/30 bg-sky-950/92 p-6 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-white">Run Complete</h2>
            {hud.deathReason && (
              <p className="mt-1.5 text-sm text-sky-200">{hud.deathReason}</p>
            )}
            {hud.isNewBest && (
              <p className="mt-2 text-xs font-semibold tracking-wider text-sky-300">
                New Personal Best
              </p>
            )}

            <div className="mt-5 grid grid-cols-3 gap-3 border-y border-sky-800 py-4 tabular-nums">
              <div>
                <div className="text-xs text-sky-300/80">Score</div>
                <div className="mt-0.5 text-lg font-bold text-white">{hud.score.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-xs text-sky-300/80">Distance</div>
                <div className="mt-0.5 text-lg font-bold text-white">{hud.distance}m</div>
              </div>
              <div>
                <div className="text-xs text-sky-300/80">Coins</div>
                <div className="mt-0.5 text-lg font-bold text-amber-300">{hud.coins}</div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-center gap-2 text-xs text-sky-200/80 tabular-nums">
              <span>Best {hud.bestScore.toLocaleString()}</span>
              <span aria-hidden="true">·</span>
              <span>Bank {hud.totalCoins.toLocaleString()} coins</span>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={handleStart}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-sky-400 text-sm font-semibold text-sky-950 transition-colors hover:bg-sky-300"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Play Again
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleOpenCharactersFromMenu}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-sky-700 bg-sky-900 text-sm font-medium text-sky-50 transition-colors hover:border-sky-300/60"
                >
                  <User className="h-4 w-4" aria-hidden="true" />
                  Characters
                </button>
                <button
                  type="button"
                  onClick={handleGoHome}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-sky-700 bg-sky-900 text-sm font-medium text-sky-50 transition-colors hover:border-sky-300/60"
                >
                  <Home className="h-4 w-4" aria-hidden="true" />
                  Home
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
