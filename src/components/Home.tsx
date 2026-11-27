"use client";

import { useCallback, useEffect, useState } from "react";
import { profile, stops } from "@/content/profile";
import { synth } from "@/game/audio";
import LevelView from "./LevelView";
import MapView from "./MapView";
import { IntroPanel, StopPanel } from "./Panel";

export default function Home() {
  const [sel, setSel] = useState(-1);
  const [playing, setPlaying] = useState<number | null>(null);
  const [completed, setCompleted] = useState<string[]>([]);
  const [found, setFound] = useState<Record<string, string[]>>({});
  const [muted, setMuted] = useState(false);

  const select = useCallback((i: number) => setSel(Math.max(0, Math.min(stops.length - 1, i))), []);

  const play = useCallback((i: number) => {
    synth.unlock();
    setSel(i);
    setPlaying(i);
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      synth.setMuted(!m);
      return !m;
    });
  }, []);

  const markCleared = useCallback((id: string, got: string[]) => {
    setCompleted((c) => (c.includes(id) ? c : [...c, id]));
    setFound((f) => ({ ...f, [id]: [...new Set([...(f[id] ?? []), ...got])] }));
  }, []);

  const exitLevel = useCallback(
    (cleared: boolean) => {
      if (playing !== null && cleared) setSel(Math.min(stops.length - 1, playing + 1));
      setPlaying(null);
    },
    [playing],
  );

  const nextLevel = useCallback(() => {
    if (playing === null) return;
    const n = playing + 1;
    if (stops[n]?.playable) play(n);
    else exitLevel(true);
  }, [playing, play, exitLevel]);

  // Arrow keys walk the map; Enter plays the selected stop.
  useEffect(() => {
    if (playing !== null) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea")) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setSel((s) => Math.min(stops.length - 1, s + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setSel((s) => Math.max(0, s - 1));
      } else if (e.key === "Enter" && !t?.closest("button, a") && sel >= 0 && stops[sel].playable) {
        play(sel);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing, sel, play]);

  return (
    <>
      <div className="site" inert={playing !== null}>
        <header className="topbar">
          <div className="brand">
            <span className="brand-name">{profile.name}</span>
            <span className="brand-role">
              {profile.role} · {profile.current}
            </span>
          </div>
          <nav className="topnav" aria-label="Contact">
            <a className="btn btn-yellow" href="/resume">
              Resume
            </a>
            <a className="btn" href={`mailto:${profile.email}`}>
              Email
            </a>
            <a className="btn" href={profile.linkedin} target="_blank" rel="noopener noreferrer">
              LinkedIn
            </a>
            <a className="btn" href={profile.github} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          </nav>
        </header>

        <main className="board">
          <section className="map-col" aria-label="Career map">
            <MapView selected={sel} completed={completed} onSelect={select} />
            <p className="map-hint">Click a stop to read it. Arrow keys work too.</p>
          </section>
          <aside className="panel" aria-live="polite">
            {sel < 0 ? (
              <IntroPanel onStart={() => select(0)} />
            ) : (
              <StopPanel
                index={sel}
                cleared={completed.includes(stops[sel].id)}
                found={found[stops[sel].id] ?? []}
                onSelect={select}
                onPlay={play}
              />
            )}
          </aside>
        </main>

        <footer className="foot">
          <span>
            <a href="/resume">Plain resume</a> ·{" "}
            <a href="https://github.com/aSysOverloaded/AsishPortfolio" target="_blank" rel="noopener noreferrer">
              Source
            </a>
          </span>
        </footer>
      </div>

      {playing !== null && (
        <LevelView
          key={stops[playing].id}
          index={playing}
          muted={muted}
          onMute={toggleMute}
          onExit={exitLevel}
          onClear={markCleared}
          onNext={nextLevel}
        />
      )}
    </>
  );
}
