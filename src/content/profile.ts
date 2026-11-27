/* Single source of truth for everything the site shows: the career map, the levels and /resume.
   Edit text here. Stops are in date order; each stop's `highlights` are log ids, shown in the map panel
   and as signs inside that stop's level. */

export interface Link {
  label: string;
  href: string;
}

export interface Metric {
  value: string;
  label: string;
}

/** One highlight: a project, a role detail or an achievement. */
export interface LogEntry {
  id: string;
  /** Short label painted on the sign in the level. Keep it under ~14 characters. */
  label: string;
  /** When it happened, e.g. "Sep 2026" or "2024 – 2026". */
  when: string;
  title: string;
  summary: string;
  metrics?: Metric[];
  bullets: string[];
  tech?: string[];
  links?: Link[];
}

/** A stop on the career map. Its id is also its level id. */
export interface Stop {
  id: string;
  /** Map label, short and upper-case friendly. */
  label: string;
  name: string;
  role: string;
  start: string;
  end: string;
  summary: string;
  highlights: string[];
  /** Tech used at this stop, in the order the gems appear in its level. */
  stack: string[];
  playable: boolean;
}

export const profile = {
  name: "Asish Panda",
  handle: "aSysOverloaded",
  role: "Software Engineer",
  current: "MTS @ Retape.AI",
  tagline: "I build LLM features wrapped in deterministic guardrails.",
  summary:
    "Software engineer with 2+ years at UiPath shipping LLM features for enterprise automation, now building AI-assisted tools at Retape.AI. I like model output fenced in by deterministic code: rules engines, validators and safety compilers. Strong in TypeScript, Node.js, Python and Go. LeetCode Knight, Codeforces Specialist.",
  email: "asishpandda@gmail.com",
  github: "https://github.com/aSysOverloaded",
  linkedin: "https://www.linkedin.com/in/asishpanda-ap/",
  x: "https://x.com/aSys_Overloaded",
};

/** The three numbers a recruiter should see first. */
export const headline: Metric[] = [
  { value: "90%", label: "less manual effort (approx.) with Autopilot, an LLM app generator · UiPath" },
  { value: "80%", label: "faster response to failing tests with an auto-triage service · UiPath" },
  { value: "Top 5%", label: "LeetCode Knight; Codeforces Specialist" },
]

const gh = (repo: string): Link => ({ label: "GitHub", href: `https://github.com/aSysOverloaded/${repo}` });

export const logs: Record<string, LogEntry> = {
  education: {
    id: "education",
    label: "B.TECH",
    when: "Dec 2020 – May 2024",
    title: "B.Tech, Electronics & Instrumentation",
    summary: "National Institute of Technology Rourkela.",
    metrics: [{ value: "8.30", label: "CGPA / 10" }],
    bullets: ["Bachelor of Technology in Electronics and Instrumentation Engineering, NIT Rourkela."],
  },

  competitive: {
    id: "competitive",
    label: "RATINGS",
    when: "During college",
    title: "Competitive programming",
    summary: "LeetCode Knight and Codeforces Specialist.",
    metrics: [
      { value: "Knight", label: "LeetCode · 1864 · top 5%" },
      { value: "Specialist", label: "Codeforces · max 1494" },
    ],
    bullets: [
      "Earned the Knight badge on LeetCode with a 1864 rating (top 5% worldwide).",
      "All-India rank 160, global rank 864 of 23k+ in LeetCode Biweekly 88.",
      "Reached Codeforces Specialist with a max rating of 1494.",
    ],
  },

  "intern-summer": {
    id: "intern-summer",
    label: "SUMMER 2023",
    when: "May – Jul 2023",
    title: "Summer intern: App Action APIs",
    summary: "Reworked the import, export and clone APIs for UiPath apps.",
    bullets: ["Moved the App Action APIs to async Node.js loops, fixing failures on payloads over 60 MB."],
    tech: ["Node.js", "REST APIs"],
  },

  "intern-winter": {
    id: "intern-winter",
    label: "WINTER 2024",
    when: "Feb – Jul 2024",
    title: "Winter intern: licensing APIs",
    summary: "Licensing APIs for Autopilot for Apps. Joined full time in July 2024.",
    bullets: [
      "Designed and built the Autopilot Apps licensing APIs for enterprise request tracking.",
      "Worked on migrating legacy pieces to structures aligned with UiPath Studio.",
    ],
    tech: ["Node.js", "REST APIs"],
  },

  autopilot: {
    id: "autopilot",
    label: "AUTOPILOT",
    when: "2024 – 2026",
    title: "Autopilot: apps from text, a PDF or a screenshot",
    summary: "Generates live UiPath app layouts from a text prompt, a PDF or a screenshot.",
    metrics: [{ value: "~90%", label: "less manual effort" }],
    bullets: [
      "Hybrid sync/async pipeline: fast answers inline, heavy generations in the background.",
      "A deterministic tag-allowlist compiler sits between the LLM and the app, so unsafe model output never renders.",
    ],
    tech: ["TypeScript", "Node.js", "LLMs"],
  },

  "test-reporting": {
    id: "test-reporting",
    label: "TEST REPORTER",
    when: "2024 – 2026",
    title: "Test-reporting service",
    summary: "A Node.js service that turns failing test runs into owned, assigned tickets.",
    metrics: [{ value: "80%", label: "faster response to failures" }],
    bullets: ["Integrates the Jira and Slack APIs: creates tickets, assigns them and tags the owner automatically."],
    tech: ["Node.js", "Jira API", "Slack API"],
  },

  "unified-auth": {
    id: "unified-auth",
    label: "UNIFIED AUTH",
    when: "2024 – 2026",
    title: "Unified auth migration",
    summary: "Led the Apps migration to unified auth across four teams.",
    metrics: [{ value: "4", label: "teams migrated" }],
    bullets: ["Standardized session lifecycles and auth policies across the four teams."],
    tech: ["Angular", "RxJS", "TypeScript"],
  },

  "monaco-xss": {
    id: "monaco-xss",
    label: "XSS-SAFE EDITOR",
    when: "2024 – 2026",
    title: "Monaco rich-text control",
    summary: "A Monaco Editor control that renders live HTML/CSS without opening the door to XSS.",
    bullets: ["Server-validated DOMPurify sanitization on every save."],
    tech: ["Monaco Editor", "DOMPurify"],
  },

  "org-migration": {
    id: "org-migration",
    label: "20K ORGS",
    when: "2024 – 2026",
    title: "OrgName → orgId migration",
    summary: "Moved org identification from OrgName to orgId across three environments.",
    metrics: [{ value: "20K+", label: "organizations migrated" }],
    bullets: ["Large-scale database migration, rolled out safely across all three environments."],
  },

  "job-tracker": {
    id: "job-tracker",
    label: "JOB TRACKER",
    when: "Feb – Mar 2026",
    title: "Job Tracker + Chrome extension",
    summary: "Log job applications fast; a Chrome extension captures a listing and opens a pre-filled form.",
    bullets: [
      "Magic-link auth and row-level security from day one.",
      "Postgres enums validate status and platform; a partial unique index blocks duplicate URLs per user.",
    ],
    tech: ["Next.js", "TypeScript", "Supabase", "PostgreSQL"],
    links: [gh("JobTracker"), { label: "Live app", href: "https://job-tracker-7lzl.vercel.app" }],
  },

  "job-queue": {
    id: "job-queue",
    label: "GO JOB QUEUE",
    when: "Jun – Sep 2026",
    title: "Distributed job queue in Go",
    summary: "A Redis-backed background job queue that does not lose jobs.",
    bullets: [
      "At-least-once delivery; crash recovery with visibility-timeout leases and heartbeats.",
      "Retries with exponential backoff and jitter, a dead-letter queue, poison-message quarantine.",
      "Lifecycle events to Kafka and Postgres; Prometheus and Grafana; deploys to Kubernetes.",
    ],
    tech: ["Go", "Redis", "Kafka", "PostgreSQL", "Kubernetes"],
    links: [gh("GoProject")],
  },

  "marketing-agent": {
    id: "marketing-agent",
    label: "RAG BROCHURES",
    when: "Jul – Sep 2026",
    title: "Personalized brochure agent (RAG)",
    summary: "Builds a personalized product brochure PDF for one customer from an uploaded catalog.",
    bullets: [
      "Retrieves and ranks matching products from the catalog PDF for the customer's profile.",
      "Marketing copy is fact-checked against the product specs before it ships.",
    ],
    tech: ["Python", "FastAPI", "LangChain", "RAG"],
    links: [gh("MarketingMaestro")],
  },

  "contact-game": {
    id: "contact-game",
    label: "PARTY GAME",
    when: "Sep 2026",
    title: "Contact, with an AI wordmaster",
    summary: "The party game Contact on phones, with an LLM that tries to guess your word first.",
    bullets: ["Rooms with 4-letter codes; swappable LLM providers, and each room can bring its own key."],
    tech: ["Python", "LLMs"],
    links: [gh("ContactGame")],
  },

  "job-search": {
    id: "job-search",
    label: "JOB HUNTER",
    when: "Sep 2026",
    title: "AI job search pipeline",
    summary: "Pulls roles from company ATS APIs, filters and dedupes them, and scores fit with Claude.",
    bullets: ["Greenhouse, Ashby, Workable, Lever and SmartRecruiters APIs, all state in local SQLite."],
    tech: ["Python", "SQLite", "Claude API"],
    links: [gh("job_search_tool")],
  },

  "sql-agent": {
    id: "sql-agent",
    label: "SQL AGENT",
    when: "Sep 2026",
    title: "AI SQL query agent",
    summary: "Natural language in, validated read-only SQL out. It runs the query and explains the result.",
    metrics: [
      { value: "11", label: "LangGraph nodes" },
      { value: "111", label: "tests in ~6 s" },
    ],
    bullets: [
      "Guardrails with no LLM in the loop: a sqlglot AST validator, read-only connections, timeouts, row caps.",
      "Self-correction loop repairs hallucinated tables and columns; invalid SQL is never returned.",
    ],
    tech: ["Python", "LangGraph", "FastAPI", "Next.js"],
    links: [gh("sql-query-ai-agent"), { label: "Live demo", href: "https://sql-query-ai-agent.vercel.app" }],
  },

  "settle-next": {
    id: "settle-next",
    label: "SETTLE NEXT",
    when: "Oct 2026 – now",
    title: "Settle Next",
    summary: "AI-assisted debt prioritization for negotiators: a rules engine plus an LLM review ranks what to work next.",
    bullets: [
      "The rules engine does the deterministic filtering; the LLM reviews what's left.",
      "In the pilot, negotiators worked its picks far more often than the default list.",
    ],
    tech: ["LLMs", "Rules engine"],
  },

  "llm-eval": {
    id: "llm-eval",
    label: "MODEL EVAL",
    when: "Oct 2026 – now",
    title: "Blind Claude vs OpenAI evaluation",
    summary: "Chose the production model with a blind evaluation and cross-family LLM judges.",
    bullets: ["Caught a prompt-wording flaw that was hiding valid results."],
    tech: ["Claude", "OpenAI"],
  },

  "db-incident": {
    id: "db-incident",
    label: "DB INCIDENT",
    when: "Oct 2026 – now",
    title: "Putting out a production database fire",
    summary: "Runaway queries pinned the production database's CPU. Here is how the fire went out.",
    bullets: [
      "Statement timeouts, debounced filters, a query rewrite and new indexes.",
      "The slowest query and the hottest lookup went from painfully slow to near-instant.",
    ],
  },

  payments: {
    id: "payments",
    label: "PAYMENTS",
    when: "Oct 2026 – now",
    title: "Payment processor hardening",
    summary: "Batched API writes, automated reconciliation and a new debit-card payment type.",
    bullets: [
      "Automated cross-system reconciliation.",
      "Built a debit-card payment type that cut the number of clients projected to run short of funds.",
    ],
    tech: ["TypeScript", "Payment APIs"],
  },
};

export const stops: Stop[] = [
  {
    id: "nit",
    label: "NIT",
    name: "NIT Rourkela",
    role: "B.Tech, Electronics & Instrumentation",
    start: "Dec 2020",
    end: "May 2024",
    summary: "Electronics degree with a CGPA of 8.30, and a lot of competitive programming on the side.",
    highlights: ["education", "competitive"],
    stack: ["Electronics", "Data structures", "Algorithms"],
    playable: true,
  },
  {
    id: "intern",
    label: "INTERN",
    name: "UiPath internships",
    role: "Software Engineering Intern",
    start: "May 2023",
    end: "Jul 2024",
    summary: "Two internships at UiPath while still in college, then a full-time role from July 2024.",
    highlights: ["intern-summer", "intern-winter"],
    stack: ["Node.js", "REST APIs", "UiPath Studio"],
    playable: true,
  },
  {
    id: "uipath",
    label: "UIPATH",
    name: "UiPath",
    role: "Software Engineer (SE1)",
    start: "Jul 2024",
    end: "Jun 2026",
    summary: "LLM features for enterprise automation, platform auth and test infrastructure.",
    highlights: ["autopilot", "test-reporting", "unified-auth", "monaco-xss", "org-migration"],
    stack: ["TypeScript", "LLMs", "Node.js", "Angular", "RxJS", "React", "Playwright", "WebdriverIO"],
    playable: true,
  },
  {
    id: "projects",
    label: "PROJECTS",
    name: "Side projects",
    role: "Built on my own time",
    start: "Feb 2026",
    end: "Sep 2026",
    summary: "AI agents, a Go job queue and a few tools for my own job search.",
    highlights: ["job-tracker", "job-queue", "marketing-agent", "contact-game", "job-search", "sql-agent"],
    stack: ["Next.js", "PostgreSQL", "Go", "Redis", "Kafka", "Kubernetes", "Python", "FastAPI", "LangGraph", "Docker"],
    playable: true,
  },
  {
    id: "retape",
    label: "RETAPE",
    name: "Retape.AI",
    role: "Member of Technical Staff",
    start: "Oct 2026",
    end: "now",
    summary: "AI-assisted tools for debt negotiators, voice agents and CRMs.",
    highlights: ["settle-next", "llm-eval", "db-incident", "payments"],
    stack: ["LLMs", "Python", "TypeScript", "React", "CRMs", "Voice agents"],
    playable: true,
  },
  {
    id: "contact",
    label: "CONTACT",
    name: "Say hello",
    role: "Open to good problems",
    start: "",
    end: "",
    summary: "If you want to talk about AI agents, infrastructure or a role, reach out.",
    highlights: [],
    stack: [],
    playable: false,
  },
];

/** Gem and chip colour for each technology. */
export const techColors: Record<string, string> = {
  Electronics: "#7c8aa5",
  "Data structures": "#10b981",
  Algorithms: "#f59e0b",
  "Node.js": "#5fa04e",
  "REST APIs": "#ff6c37",
  "UiPath Studio": "#fa4616",
  TypeScript: "#3178c6",
  LLMs: "#d97757",
  Angular: "#dd0031",
  RxJS: "#b7178c",
  React: "#3fc5e8",
  Playwright: "#2ead33",
  WebdriverIO: "#ea5906",
  "Next.js": "#3a3a3a",
  PostgreSQL: "#336791",
  Go: "#00add8",
  Redis: "#dc382d",
  Kafka: "#6b6b6b",
  Kubernetes: "#326ce5",
  Python: "#e5b622",
  FastAPI: "#009688",
  LangGraph: "#1c9c8c",
  Docker: "#2496ed",
  CRMs: "#ec4899",
  "Voice agents": "#a855f7",
};

export const stopPeriod = (s: Stop) => (s.start ? `${s.start} – ${s.end}` : "");

/** Plain-text skill groups for the /resume page and the intro panel. */
export const skillGroups: { group: string; items: string[] }[] = [
  { group: "Languages", items: ["Python", "TypeScript", "JavaScript", "Go", "SQL", "C++", "Java"] },
  {
    group: "AI / LLM",
    items: ["AI agents", "LangGraph", "LangChain", "Structured outputs", "Prompt engineering", "RAG", "Hybrid search (BM25 + vector)", "Embeddings"],
  },
  { group: "Backend", items: ["Node.js", "Go", "FastAPI", "REST APIs", "Microservices"] },
  { group: "Frontend", items: ["React", "Next.js", "Angular", "HTML", "CSS"] },
  { group: "Data", items: ["PostgreSQL", "MySQL", "MongoDB", "Supabase", "Qdrant"] },
  { group: "Cloud & DevOps", items: ["AWS", "Azure", "Docker", "Kubernetes", "GitHub Actions", "Vercel", "Render"] },
  { group: "Testing", items: ["Pytest", "Playwright", "WebdriverIO"] },
];
