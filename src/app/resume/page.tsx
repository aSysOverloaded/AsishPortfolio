import type { Metadata } from "next";
import Link from "next/link";
import { logs, profile, skillGroups, stopPeriod, stops, type Stop } from "@/content/profile";

export const metadata: Metadata = {
  title: "Asish Panda · Resume",
  description: "Resume of Asish Panda, software engineer: AI agents, LLM guardrails, TypeScript, Python and Go.",
};

const byId = (id: string) => stops.find((s) => s.id === id) as Stop;

function Metrics({ id }: { id: string }) {
  const m = logs[id]?.metrics;
  if (!m) return null;
  return (
    <p className="cv-metrics">
      {m.map((x) => (
        <span key={x.label}>
          <b>{x.value}</b> {x.label}
        </span>
      ))}
    </p>
  );
}

function Item({ id, showWhen }: { id: string; showWhen?: boolean }) {
  const l = logs[id];
  return (
    <div className="cv-item">
      <header>
        <h4>{l.title}</h4>
        {showWhen && <span className="cv-period">{l.when}</span>}
      </header>
      <p>{l.summary}</p>
      <Metrics id={id} />
      <ul>
        {l.bullets.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
      {l.links && (
        <p className="cv-item-links">
          {l.links.map((k) => (
            <a key={k.href} href={k.href} target="_blank" rel="noopener noreferrer">
              {k.label} ↗
            </a>
          ))}
        </p>
      )}
    </div>
  );
}

export default function Resume() {
  // Most recent first, as resumes usually are.
  const jobs = ["retape", "uipath", "intern"].map(byId);
  const projects = [...byId("projects").highlights].reverse();
  const edu = logs.education;
  const cp = logs.competitive;
  return (
    <main className="cv">
      <header className="cv-head">
        <h1>{profile.name}</h1>
        <p className="cv-role">
          {profile.role} · {profile.current}
        </p>
        <nav className="cv-links" aria-label="Contact">
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
          <a href={profile.github} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
          <a href={profile.x} target="_blank" rel="noopener noreferrer">
            X
          </a>
        </nav>
        <Link className="btn btn-yellow cv-play" href="/">
          ← Career map
        </Link>
      </header>

      <section>
        <h2>Summary</h2>
        <p>{profile.summary}</p>
      </section>

      <section>
        <h2>Experience</h2>
        {jobs.map((job) => (
          <article className="cv-job" key={job.id}>
            <header>
              <h3>
                {job.role} <span>· {job.id === "intern" ? "UiPath" : job.name}</span>
              </h3>
              <span className="cv-period">{stopPeriod(job)}</span>
            </header>
            {job.highlights.map((id) => (
              <Item key={id} id={id} showWhen={job.id === "intern"} />
            ))}
          </article>
        ))}
      </section>

      <section>
        <h2>Projects</h2>
        {projects.map((id) => (
          <Item key={id} id={id} showWhen />
        ))}
      </section>

      <section>
        <h2>Skills</h2>
        <dl className="cv-skills">
          {skillGroups.map((g) => (
            <div key={g.group}>
              <dt>{g.group}</dt>
              <dd>{g.items.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2>Education</h2>
        <div className="cv-item">
          <header>
            <h4>{edu.title} · National Institute of Technology Rourkela</h4>
            <span className="cv-period">{edu.when}</span>
          </header>
          <p>CGPA 8.30 / 10</p>
        </div>
      </section>

      <section>
        <h2>Competitive programming</h2>
        <ul>
          {cp.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
