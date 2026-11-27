"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { logs, stopPeriod, stops, techColors } from "@/content/profile";
import { synth } from "@/game/audio";
import { Game, type ClearStats, type HudState } from "@/game/game";
import type { Action } from "@/game/input";
import TouchControls from "./TouchControls";

const coarseQuery = "(pointer: coarse)";
const subscribeCoarse = (cb: () => void) => {
  const m = window.matchMedia(coarseQuery);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

interface Props {
  index: number;
  muted: boolean;
  onMute: () => void;
  /** Leave the level. `cleared` is true when leaving from the level-clear card. */
  onExit: (cleared: boolean) => void;
  onClear: (id: string, found: string[]) => void;
  onNext: () => void;
}

function fmtTime(s: number) {
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

function SignCard({ id }: { id: string }) {
  const l = logs[id];
  if (!l) return null;
  return (
    <div className="sign-card" role="status">
      <span className="sc-when">{l.when}</span>
      <b className="sc-title">{l.title}</b>
      <span className="sc-sum">{l.summary}</span>
      {l.metrics && (
        <span className="sc-metrics">
          {l.metrics.slice(0, 2).map((m) => (
            <span key={m.label}>
              <b>{m.value}</b> {m.label}
            </span>
          ))}
        </span>
      )}
      {l.links && (
        <span className="sc-links">
          {l.links.map((k) => (
            <a key={k.href} href={k.href} target="_blank" rel="noopener noreferrer">
              {k.label} ↗
            </a>
          ))}
        </span>
      )}
    </div>
  );
}

export default function LevelView({ index, muted, onMute, onExit, onClear, onNext }: Props) {
  const stop = stops[index];
  const next = stops[index + 1];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const onClearRef = useRef(onClear);
  const [hud, setHud] = useState<HudState | null>(null);
  const [sign, setSign] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [cleared, setCleared] = useState<ClearStats | null>(null);
  const [notice, setNotice] = useState<{ text: string; key: number } | null>(null);
  const [intro, setIntro] = useState(true);
  const touch = useSyncExternalStore(subscribeCoarse, () => window.matchMedia(coarseQuery).matches, () => false);

  useEffect(() => {
    onClearRef.current = onClear;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    synth.unlock();
    synth.startMusic();
    const game = new Game(canvas, stop.id, {
      hud: setHud,
      sign: setSign,
      notice: (text) => setNotice({ text, key: performance.now() }),
      clear: (s) => {
        setCleared(s);
        onClearRef.current(stop.id, s.found);
      },
    });
    gameRef.current = game;
    const t = window.setTimeout(() => setIntro(false), 4500);
    return () => {
      window.clearTimeout(t);
      game.destroy();
      gameRef.current = null;
      synth.stopMusic();
    };
  }, [stop.id]);

  useEffect(() => {
    if (gameRef.current) gameRef.current.touchMode = touch;
  }, [touch]);

  useEffect(() => {
    gameRef.current?.setPaused(paused || cleared !== null);
  }, [paused, cleared]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "Escape" && !cleared) {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.code === "KeyM") {
        onMute();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cleared, onMute]);

  const restart = useCallback(() => {
    setPaused(false);
    setCleared(null);
    gameRef.current?.restart();
  }, []);

  const press = useCallback((a: Action) => gameRef.current?.input.press(a), []);
  const release = useCallback((a: Action) => gameRef.current?.input.release(a), []);

  const nextPlayable = next?.playable ? next : null;

  return (
    <div className="level" role="dialog" aria-modal="true" aria-label={`${stop.name} level`}>
      <canvas ref={canvasRef} className="level-canvas" aria-label={`${stop.name}: a short platformer level`} />

      {hud && (
        <div className="lv-hud">
          <div className="lv-group">
            <span className="lv-hearts" aria-label={`${hud.hearts} of ${hud.maxHearts} hearts`}>
              {Array.from({ length: hud.maxHearts }, (_, i) => (
                <i key={i} className={i < hud.hearts ? "heart on" : "heart"} />
              ))}
            </span>
            <span className="lv-stat" title="Tech gems found">
              <i className="ico-gem" />
              TECH {hud.gems}
              <small>/{hud.gemsTotal}</small>
            </span>
            <span className="lv-stat" title="Signs read">
              SIGNS {hud.signsRead}
              <small>/{hud.signsTotal}</small>
            </span>
          </div>
          <div className="lv-title">
            <b>{stop.name}</b>
            <span>{stopPeriod(stop)}</span>
          </div>
          <div className="lv-group lv-right">
            <button type="button" className="lv-btn" onClick={onMute} aria-label={muted ? "Turn sound on" : "Turn sound off"}>
              {muted ? "SOUND OFF" : "SOUND ON"}
            </button>
            <button type="button" className="lv-btn" onClick={() => setPaused(true)}>
              PAUSE
            </button>
            <button type="button" className="lv-btn lv-exit" onClick={() => onExit(false)}>
              EXIT TO MAP
            </button>
          </div>
        </div>
      )}

      {hud && hud.chai > 0 && (
        <div className="lv-chai">
          <span>CHAI BOOST</span>
          <div>
            <i style={{ width: `${hud.chai * 100}%` }} />
          </div>
        </div>
      )}

      {sign && <SignCard key={sign} id={sign} />}

      {intro && !sign && !cleared && (
        <div className="lv-intro">
          <b>{stop.name}</b>
          <span>{stopPeriod(stop)}</span>
          <small>
            {touch
              ? "Use the pad to run and jump. Walk up to a sign to read it."
              : "← → run · Space jump (press again in the air) · X slash bugs · walk up to a sign to read it"}
          </small>
        </div>
      )}

      {notice && (
        <div key={notice.key} className="lv-notice">
          {notice.text}
        </div>
      )}

      {touch && !paused && !cleared && <TouchControls onPress={press} onRelease={release} />}

      {paused && !cleared && (
        <div className="lv-backdrop">
          <section className="card-panel" role="dialog" aria-modal="true" aria-label="Paused">
            <h2 className="card-title">Paused</h2>
            <div className="card-actions">
              <button type="button" className="btn btn-yellow" onClick={() => setPaused(false)} autoFocus>
                ▶ Resume
              </button>
              <button type="button" className="btn" onClick={restart}>
                Restart level
              </button>
              <button type="button" className="btn" onClick={() => onExit(false)}>
                Back to the map
              </button>
            </div>
            <p className="card-hint">← → run · Space jump (twice in the air) · ↓ drop through a ledge · X slash · M sound</p>
          </section>
        </div>
      )}

      {cleared && (
        <div className="lv-backdrop">
          <section className="card-panel" role="dialog" aria-modal="true" aria-label="Level clear">
            <p className="card-eyebrow">Level clear!</p>
            <h2 className="card-title">{stop.name}</h2>
            <div className="clear-stats">
              <div>
                <b>
                  {cleared.signsRead}/{cleared.signsTotal}
                </b>
                <span>signs read</span>
              </div>
              <div>
                <b>
                  {cleared.found.length}/{cleared.gemsTotal}
                </b>
                <span>tech found</span>
              </div>
              <div>
                <b>
                  {cleared.bugs}/{cleared.bugsTotal}
                </b>
                <span>bugs fixed</span>
              </div>
              <div>
                <b>{fmtTime(cleared.time)}</b>
                <span>time</span>
              </div>
            </div>
            <div className="chips chips-center" aria-label="Tech stack">
              {stop.stack.map((t) => (
                <span
                  key={t}
                  className={cleared.found.includes(t) ? "chip" : "chip missing"}
                  style={{ "--c": techColors[t] } as React.CSSProperties}
                >
                  <i />
                  {t}
                </span>
              ))}
            </div>
            <div className="card-actions">
              {nextPlayable && (
                <button type="button" className="btn btn-yellow" onClick={onNext} autoFocus>
                  Next: {nextPlayable.name} →
                </button>
              )}
              <button type="button" className="btn" onClick={() => onExit(true)} autoFocus={!nextPlayable}>
                Back to the map
              </button>
              <button type="button" className="btn btn-link" onClick={restart}>
                play again
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
