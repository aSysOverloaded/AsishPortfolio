"use client";

import { headline, logs, profile, stopPeriod, stops, techColors } from "@/content/profile";

export function IntroPanel({ onStart }: { onStart: () => void }) {
  return (
    <div className="panel-body">
      <p className="tag">Hi, I&apos;m Asish</p>
      <h2>{profile.tagline}</h2>
      <p>{profile.summary}</p>
      <div className="stat-tiles">
        {headline.map((m) => (
          <div key={m.value} className="stat-tile">
            <b>{m.value}</b>
            <span>{m.label}</span>
          </div>
        ))}
      </div>
      <div className="panel-actions">
        <button type="button" className="btn btn-yellow" onClick={onStart}>
          Start the journey →
        </button>
      </div>
      <p className="hint">Or click any stop on the map. Each stop has a one-minute level, if you feel like playing.</p>
    </div>
  );
}

interface StopProps {
  index: number;
  cleared: boolean;
  /** Technologies picked up as gems in this stop's level. */
  found: string[];
  onSelect: (i: number) => void;
  onPlay: (i: number) => void;
}

export function StopPanel({ index, cleared, found, onSelect, onPlay }: StopProps) {
  const s = stops[index];
  const isContact = s.id === "contact";
  // Only show per-item dates when they differ within a stop (projects, internships).
  const showWhen = new Set(s.highlights.map((id) => logs[id]?.when)).size > 1;
  return (
    <div className="panel-body" key={s.id}>
      <p className="tag">
        Stop {index + 1} of {stops.length}
        {s.start ? ` · ${stopPeriod(s)}` : ""}
        {cleared ? " · cleared" : ""}
      </p>
      <h2>{s.name}</h2>
      <p className="role">{s.role}</p>
      <p>{s.summary}</p>

      {s.stack.length > 0 && (
        <div className="stack">
          <p className="stack-label">
            Tech stack{found.length ? ` · ${found.length} of ${s.stack.length} gems found` : ""}
          </p>
          <div className="chips">
            {s.stack.map((t) => (
              <span key={t} className="chip" style={{ "--c": techColors[t] } as React.CSSProperties}>
                <i />
                {t}
              </span>
            ))}
          </div>
        </div>
      )}

      {isContact ? (
        <div className="contact">
          <p className="contact-email">
            <span>Email</span>
            <a href={`mailto:${profile.email}`}>{profile.email}</a>
          </p>
          <div className="link-row">
            <a className="btn" href={profile.linkedin} target="_blank" rel="noopener noreferrer">
              LinkedIn ↗
            </a>
            <a className="btn" href={profile.github} target="_blank" rel="noopener noreferrer">
              GitHub ↗
            </a>
            <a className="btn" href={profile.x} target="_blank" rel="noopener noreferrer">
              X ↗
            </a>
            <a className="btn btn-yellow" href="/resume">
              Resume
            </a>
          </div>
        </div>
      ) : (
        <ul className="highlights">
          {s.highlights.map((id) => {
            const l = logs[id];
            if (!l) return null;
            return (
              <li key={id}>
                <div className="hl-head">
                  <b>{l.title}</b>
                  {showWhen && <span>{l.when}</span>}
                </div>
                <p>{l.summary}</p>
                {l.metrics && (
                  <p className="hl-metrics">
                    {l.metrics.map((m) => (
                      <span key={m.label}>
                        <b>{m.value}</b> {m.label}
                      </span>
                    ))}
                  </p>
                )}
                {l.links && (
                  <p className="hl-links">
                    {l.links.map((k) => (
                      <a key={k.href} href={k.href} target="_blank" rel="noopener noreferrer">
                        {k.label} ↗
                      </a>
                    ))}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="panel-actions">
        {s.playable && (
          <button type="button" className="btn btn-yellow" onClick={() => onPlay(index)}>
            {cleared ? "Play again" : "▶ Play this level"}
          </button>
        )}
        <div className="pager">
          <button type="button" className="btn" onClick={() => onSelect(index - 1)} disabled={index === 0} aria-label="Previous stop">
            ←
          </button>
          <button type="button" className="btn" onClick={() => onSelect(index + 1)} disabled={index === stops.length - 1}>
            Next stop →
          </button>
        </div>
      </div>
    </div>
  );
}
