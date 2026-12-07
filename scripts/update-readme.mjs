#!/usr/bin/env node
/**
 * Auto-updating Interactive GitHub Profile README & Animated SVG Generator
 * Repository: MMHT2000/MMHT2000
 *
 * Generates dark & light adaptive, CSS-animated SVG assets:
 *  - assets/banner-{dark,light}.svg        (Animated architectural hero banner)
 *  - assets/card-{id}-{dark,light}.svg     (6 clickable Bento flagship project cards)
 *  - assets/activity-wave-{dark,light}.svg (Live 52-week contribution momentum chart)
 *  - assets/github-stats-{dark,light}.svg  (Live GitHub KPI metrics card)
 *  - assets/top-langs-{dark,light}.svg     (Animated language distribution card)
 *
 * Updates the auto-synced sections inside README.md via GitHub Actions daily.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const ASSETS_DIR = path.join(ROOT_DIR, 'assets');
const README_PATH = path.join(ROOT_DIR, 'README.md');

const USERNAME = process.env.GITHUB_USERNAME || 'MMHT2000';
const TOKEN = process.env.PROFILE_TOKEN || process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';

const EXCLUDED_FORKS_FROM_LANGS = new Set([
  'map-of-github',
  'mmht2000',
  'flow-privacy',
]);

const EXCLUDED_FROM_RECENT_ACTIVITY = new Set([
  'mmht2000',
  'map-of-github',
  'flow-privacy',
  'awt_summer_25-26_23-50302-1',
  'webtech-m-_23-50302-1',
  'awt-labtask-final',
  'happy-birthday',
]);

const REPO_LABELS = {
  'Fusel-A-Fuel-Supply-Intelligence-and-Resilience-Platform': 'Fusel',
  'CG-Project-AIUB-KLCC-Seprated': 'KLCC-CG-Simulation',
};

const REPO_SUMMARIES = {
  'Aali-AI': 'Human-in-the-loop flood disaster intelligence with 42-byte Starlink/SMPP SOS packets & Gemini Flash dialect NLP',
  'ASM-Studio-2026': 'Modern Intel 8086 Microprocessor IDE, visual hardware simulator & multi-LLM tutor (Web + Electron)',
  'Float_Ops': '4th Place @ SUST CSE Carnival 2026 — Multi-provider MFS liquidity & float forecasting engine (5 ML models)',
  'Fusel-A-Fuel-Supply-Intelligence-and-Resilience-Platform': 'BUP CSE Fest 2026 Finalist — National fuel network resilience & linear-programming allocation platform',
  'flow_budget': 'Offline-first Flutter personal finance & expense tracker with encrypted SQLite & Google Drive sync',
  'Whack-Hasina': 'Browser arcade game with procedural 8-bit Web Audio API synthesizer and boss arenas',
  'NoteBasket': 'C# .NET Framework Windows Forms academic note-sharing desktop platform with SQL Server & 5-tier RBAC',
  'Law-Firm-Simulation': 'Enterprise Java Swing + MySQL law firm operations simulation with Admin, Lawyer, and Client portals',
  'CG-Project-AIUB-KLCC-Seprated': 'C++ OpenGL / GLUT interactive 3D computer graphics simulation of Kuala Lumpur City Centre (KLCC)',
  'Rhythms-Music-Player': 'Python desktop audio player with custom playback interface',
};

const FLAGSHIP_CARDS = [
  {
    id: 'iba-arena',
    eyebrow: 'LIVE IN PRODUCTION  ·  PRIVATE REPO',
    title: 'IBA Arena — MBA Admission Platform',
    line1: 'Evidence-based IBA (DU) MBA prep platform with FSRS spaced',
    line2: 'repetition, Bluebook KaTeX runner, and 95% CI readiness modeling.',
    metric: 'iba.incredibleasia.org',
    accentDark: '#38bdf8',
    accentLight: '#0284c7',
    tags: ['Next.js 16', 'React 19', 'PostgreSQL 16', 'Prisma', 'Gemini 3.8'],
  },
  {
    id: 'float-ops',
    eyebrow: '4TH PLACE  ·  SUST CSE CARNIVAL 2026',
    title: 'Float_Ops — MFS Liquidity Engine',
    line1: 'Multi-provider liquidity & float decision-support platform for',
    line2: 'bKash, Nagad & Rocket with 5 ML models and deterministic safety.',
    metric: '86–99% ML Accuracy',
    accentDark: '#34d399',
    accentLight: '#059669',
    tags: ['Python', 'Flask ML', 'Node.js', 'MongoDB', 'Conformal ML'],
  },
  {
    id: 'asm-studio',
    eyebrow: 'FLAGSHIP OPEN SOURCE  ·  v1.1.0',
    title: 'ASM Studio 2026 — Intel 8086 IDE',
    line1: 'Cycle-accurate Intel 8086 assembler, visual register & memory',
    line2: 'simulator, and multi-LLM tutor for Web, Linux & Windows desktop.',
    metric: 'Web + Electron + .NET 10',
    accentDark: '#818cf8',
    accentLight: '#4f46e5',
    tags: ['TypeScript', 'React 18', 'x86 Core', 'Electron', '.NET 10'],
  },
  {
    id: 'fusel',
    eyebrow: 'FINALIST  ·  BUP CSE FEST 2026',
    title: 'Fusel — Fuel Supply Intelligence',
    line1: 'Crisis-resilience platform predicting depot shortages via Linear',
    line2: 'Programming allocation, circuit breakers & Grafana observability.',
    metric: 'LP Solver + Prometheus',
    accentDark: '#f59e0b',
    accentLight: '#d97706',
    tags: ['NestJS 12', 'Next.js 16', 'PostgreSQL 17', 'Redis 7', 'LP Solver'],
  },
  {
    id: 'aali-ai',
    eyebrow: 'DISASTER INTELLIGENCE  ·  MULTI-PLATFORM',
    title: 'Aali AI — Flood Resilience Command',
    line1: 'Cellular-blackout flood response for Feni with 42-byte Starlink',
    line2: 'D2C / SMPP SOS decoding, Noakhali dialect NLP & SHA-256 ledgers.',
    metric: '42-Byte SOS Codec',
    accentDark: '#f43f5e',
    accentLight: '#e11d48',
    tags: ['NestJS 10', 'React 18', 'Flutter', 'SMPP v3.4', 'Gemini Flash'],
  },
  {
    id: 'flow-budget',
    eyebrow: 'CROSS-PLATFORM MOBILE  ·  LOCAL-FIRST',
    title: 'Flow Budget — Personal Finance App',
    line1: 'Offline-first Flutter expense & lending tracker with encrypted',
    line2: 'SQLite storage, PIN/biometric lock, PDF export & Drive backup.',
    metric: 'Zero-Knowledge Sync',
    accentDark: '#2dd4bf',
    accentLight: '#0d9488',
    tags: ['Flutter', 'Dart', 'SQLite', 'Drive API', 'fl_chart'],
  },
];

const LANGUAGE_COLORS = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Dart: '#00B4AB',
  Python: '#3572A5',
  'C++': '#f34b7d',
  'C#': '#178600',
  Java: '#b07219',
  HTML: '#e34c26',
  CSS: '#563d7c',
  C: '#555555',
  PHP: '#4F5D95',
  Shell: '#89e051',
  PowerShell: '#012456',
  Kotlin: '#A97BFF',
  Dockerfile: '#384d54',
};

const THEMES = {
  dark: {
    bg: '#0d1117',
    surface: '#161b22',
    surfaceAlt: '#1c2128',
    border: '#30363d',
    borderStrong: '#3b434b',
    text: '#f0f6fc',
    subtext: '#9198a1',
    muted: '#6e7681',
    accent: '#38bdf8',
    accent2: '#818cf8',
    emerald: '#34d399',
    grid: '#21262d',
    barTrack: '#21262d',
    pillBg: '#161b22',
    pillBorder: '#30363d',
    tagBg: '#161b22',
    tagBorder: '#30363d',
    tagText: '#c9d1d9',
  },
  light: {
    bg: '#ffffff',
    surface: '#f6f8fa',
    surfaceAlt: '#eef2f6',
    border: '#d0d7de',
    borderStrong: '#bbc3cc',
    text: '#1f2328',
    subtext: '#57606a',
    muted: '#6e7781',
    accent: '#0284c7',
    accent2: '#4f46e5',
    emerald: '#059669',
    grid: '#eaeef2',
    barTrack: '#eaeef2',
    pillBg: '#f6f8fa',
    pillBorder: '#d0d7de',
    tagBg: '#f6f8fa',
    tagBorder: '#d0d7de',
    tagText: '#24292f',
  },
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatNumber(num) {
  return Number(num || 0).toLocaleString('en-US');
}

function formatShortDate(iso) {
  if (!iso) return 'N/A';
  return iso.slice(0, 10);
}

function formatUtcTimestamp(date) {
  const iso = date.toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}

async function fetchGitHubGraphQL(query, variables) {
  const headers = {
    'Content-Type': 'application/json',
    'User-Agent': 'MMHT2000-Profile-Auto-Updater',
  };
  if (TOKEN) {
    headers.Authorization = `Bearer ${TOKEN}`;
  }

  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${await res.text()}`);
  }

  const payload = await res.json();
  if (payload.errors && payload.errors.length > 0) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(payload.errors)}`);
  }
  return payload.data;
}

function computeCalendarMetrics(calendar) {
  const weeks = calendar?.weeks || [];
  const days = [];
  const weeklyTotals = [];

  for (const week of weeks) {
    let weekSum = 0;
    let firstDate = '';
    for (const day of week.contributionDays || []) {
      days.push(day);
      weekSum += day.contributionCount || 0;
      if (!firstDate && day.date) firstDate = day.date;
    }
    if (firstDate) {
      weeklyTotals.push({ date: firstDate, count: weekSum });
    }
  }

  let activeDays = 0;
  let longestStreak = 0;
  let running = 0;

  for (const day of days) {
    if (day.contributionCount > 0) {
      activeDays += 1;
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 0;
    }
  }

  let currentStreak = 0;
  for (let i = days.length - 1; i >= 0; i -= 1) {
    if (days[i].contributionCount > 0) {
      currentStreak += 1;
    } else if (i === days.length - 1) {
      continue;
    } else {
      break;
    }
  }

  return {
    totalContributions: calendar?.totalContributions || 0,
    activeDays,
    longestStreak,
    currentStreak,
    weeklyTotals,
  };
}

function computeLanguageBreakdown(repos) {
  const totals = new Map();
  const colors = new Map();

  for (const repo of repos) {
    if (EXCLUDED_FORKS_FROM_LANGS.has(repo.name.toLowerCase())) continue;
    for (const edge of repo.languages?.edges || []) {
      const lang = edge.node?.name;
      const size = edge.size || 0;
      if (!lang || size <= 0) continue;
      totals.set(lang, (totals.get(lang) || 0) + size);
      if (edge.node?.color && !colors.has(lang)) {
        colors.set(lang, edge.node.color);
      }
    }
  }

  const grandTotal = Array.from(totals.values()).reduce((sum, v) => sum + v, 0) || 1;
  return Array.from(totals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, bytes]) => ({
      name,
      bytes,
      percentage: (bytes / grandTotal) * 100,
      color: LANGUAGE_COLORS[name] || colors.get(name) || '#8b949e',
    }));
}

function renderBannerSvg(themeKey) {
  const t = THEMES[themeKey];
  const gridLines = [];
  for (let x = 40; x < 1200; x += 48) {
    gridLines.push(`<line x1="${x}" y1="0" x2="${x}" y2="246" stroke="${t.grid}" stroke-width="1" />`);
  }
  for (let y = 38; y < 246; y += 48) {
    gridLines.push(`<line x1="0" y1="${y}" x2="1200" y2="${y}" stroke="${t.grid}" stroke-width="1" />`);
  }

  return `<svg width="1200" height="246" viewBox="0 0 1200 246" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="MD. Mohaiminul Haque — Software Engineer, Head of Content, Applied ML Builder">
  <style>
    @keyframes pulseRing {
      0% { transform: scale(1); opacity: 0.75; }
      70% { transform: scale(2.2); opacity: 0; }
      100% { transform: scale(2.2); opacity: 0; }
    }
    @keyframes scanBar {
      0% { transform: translateX(-360px); }
      100% { transform: translateX(1240px); }
    }
    @keyframes cursorBlink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    @keyframes fadeUp {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .pulse-ring { transform-box: fill-box; transform-origin: center; animation: pulseRing 2.6s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
    .scan-bar { animation: scanBar 5.5s linear infinite; }
    .cursor { animation: cursorBlink 1.15s steps(1) infinite; }
    .f1 { animation: fadeUp 0.55s ease-out both; }
    .f2 { animation: fadeUp 0.55s 0.1s ease-out both; }
    .f3 { animation: fadeUp 0.55s 0.2s ease-out both; }
    @media (prefers-reduced-motion: reduce) {
      .pulse-ring, .scan-bar, .cursor, .f1, .f2, .f3 { animation: none; }
    }
  </style>
  <defs>
    <clipPath id="banner-clip-${themeKey}">
      <rect width="1200" height="246" rx="14" />
    </clipPath>
    <linearGradient id="accent-bar-${themeKey}" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.accent}" />
      <stop offset="50%" stop-color="${t.accent2}" />
      <stop offset="100%" stop-color="${t.emerald}" />
    </linearGradient>
    <linearGradient id="scan-glow-${themeKey}" x1="0" y1="0" x2="340" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="0" />
      <stop offset="50%" stop-color="#ffffff" stop-opacity="0.85" />
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0" />
    </linearGradient>
    <radialGradient id="glow-${themeKey}" cx="86%" cy="20%" r="58%">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="${themeKey === 'dark' ? '0.18' : '0.11'}" />
      <stop offset="100%" stop-color="${t.bg}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="glow2-${themeKey}" cx="14%" cy="92%" r="42%">
      <stop offset="0%" stop-color="${t.accent2}" stop-opacity="${themeKey === 'dark' ? '0.12' : '0.08'}" />
      <stop offset="100%" stop-color="${t.bg}" stop-opacity="0" />
    </radialGradient>
  </defs>

  <g clip-path="url(#banner-clip-${themeKey})">
    <rect width="1200" height="246" fill="${t.bg}" />
    <g opacity="0.5">${gridLines.join('')}</g>
    <rect width="1200" height="246" fill="url(#glow-${themeKey})" />
    <rect width="1200" height="246" fill="url(#glow2-${themeKey})" />

    <!-- Animated top accent rail -->
    <rect x="0" y="0" width="1200" height="4" fill="url(#accent-bar-${themeKey})" />
    <rect class="scan-bar" x="0" y="0" width="340" height="4" fill="url(#scan-glow-${themeKey})" opacity="0.65" />

    <!-- Live availability status pill -->
    <g class="f1">
      <rect x="48" y="32" width="442" height="28" rx="14" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1" />
      <circle class="pulse-ring" cx="66" cy="46" r="4" fill="${t.emerald}" />
      <circle cx="66" cy="46" r="4" fill="${t.emerald}" />
      <text x="80" y="50.5" fill="${t.subtext}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="11.2" font-weight="600" letter-spacing="0.7">OPEN TO SWE &amp; APPLIED ML ROLES  ·  DHAKA, BD  ·  @MMHT2000</text>
    </g>

    <!-- Primary Display Name -->
    <g class="f2">
      <text x="48" y="110" fill="${t.text}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="44" font-weight="800" letter-spacing="-0.9">MD. Mohaiminul Haque</text>
      <rect class="cursor" x="48" y="130" width="3.5" height="19" rx="1.75" fill="${t.accent}" />
      <text x="61" y="145" fill="${t.accent}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="18.5" font-weight="600">Software Engineer  ·  Head of Content  ·  Applied ML Builder</text>
    </g>

    <!-- Grounding Meta Lines -->
    <g class="f3">
      <text x="48" y="182" fill="${t.subtext}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="13.5" font-weight="500">B.Sc. CSE (Software Engineering) @ AIUB  ·  Founder @ DevMuse Studio</text>
      <text x="48" y="205" fill="${t.muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="13" font-weight="400">Head of Content @ Incredible Asia (150+ Guides)  ·  Editorial @ Epic FootSteps</text>
    </g>

    <!-- Right-side Recognition Card -->
    <g class="f2">
      <rect x="836" y="34" width="316" height="178" rx="12" fill="${t.surface}" stroke="${t.border}" stroke-width="1" />
      <text x="858" y="61" fill="${t.muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="10.5" font-weight="700" letter-spacing="1.2">RECOGNITION &amp; HONORS</text>
      <line x1="858" y1="72" x2="1130" y2="72" stroke="${t.border}" stroke-width="1" />

      <circle cx="864" cy="98" r="3.8" fill="${t.accent}" />
      <text x="878" y="102" fill="${t.text}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="12.5" font-weight="600">4th Place — SUST CSE Carnival 2026</text>

      <circle cx="864" cy="128" r="3.8" fill="${t.accent2}" />
      <text x="878" y="132" fill="${t.text}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="12.5" font-weight="600">EricssonEdge Academia 2026 (1 of 1,000)</text>

      <circle cx="864" cy="158" r="3.8" fill="${t.emerald}" />
      <text x="878" y="162" fill="${t.text}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="12.5" font-weight="600">Finalist — BUP CSE Fest 2026</text>

      <circle cx="864" cy="188" r="3.8" fill="#f59e0b" />
      <text x="878" y="192" fill="${t.text}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="12.5" font-weight="600">National Winner — RYZE 2025 (1 of 6)</text>
    </g>
  </g>
  <rect x="0.5" y="0.5" width="1199" height="245" rx="14" stroke="${t.border}" stroke-width="1" />
</svg>
`;
}

function renderProjectCardSvg(themeKey, card) {
  const t = THEMES[themeKey];
  const accent = themeKey === 'dark' ? card.accentDark : card.accentLight;

  let tagX = 24;
  const tagNodes = card.tags
    .map((tag) => {
      const width = Math.max(54, Math.round(tag.length * 6.8 + 20));
      if (tagX + width > 562) return '';
      const node = `
    <g>
      <rect x="${tagX}" y="156" width="${width}" height="24" rx="6" fill="${t.tagBg}" stroke="${t.tagBorder}" stroke-width="1" />
      <text x="${tagX + width / 2}" y="171.5" text-anchor="middle" fill="${t.tagText}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="10.8" font-weight="600">${escapeXml(tag)}</text>
    </g>`;
      tagX += width + 8;
      return node;
    })
    .join('');

  const metricW = Math.max(106, Math.round(card.metric.length * 6.4 + 24));
  const metricX = 561 - metricW;

  return `<svg width="585" height="202" viewBox="0 0 585 202" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeXml(card.title)}">
  <defs>
    <clipPath id="card-clip-${card.id}-${themeKey}">
      <rect width="585" height="202" rx="12" />
    </clipPath>
    <radialGradient id="card-glow-${card.id}-${themeKey}" cx="96%" cy="6%" r="55%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="${themeKey === 'dark' ? '0.16' : '0.10'}" />
      <stop offset="100%" stop-color="${t.bg}" stop-opacity="0" />
    </radialGradient>
  </defs>

  <g clip-path="url(#card-clip-${card.id}-${themeKey})">
    <rect width="585" height="202" fill="${t.bg}" />
    <rect width="585" height="202" fill="url(#card-glow-${card.id}-${themeKey})" />
    <rect x="0" y="0" width="585" height="3.5" fill="${accent}" />

    <!-- Eyebrow + Right Metric Pill -->
    <circle cx="29" cy="33" r="3.5" fill="${accent}" />
    <text x="41" y="36.5" fill="${accent}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="10.5" font-weight="700" letter-spacing="0.8">${escapeXml(card.eyebrow)}</text>

    <rect x="${metricX}" y="21" width="${metricW}" height="23" rx="11.5" fill="${t.surface}" stroke="${t.border}" stroke-width="1" />
    <text x="${metricX + metricW / 2}" y="35.8" text-anchor="middle" fill="${t.subtext}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="10.2" font-weight="600">${escapeXml(card.metric)}</text>

    <!-- Title & Arrow indicator -->
    <text x="24" y="75" fill="${t.text}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="20.5" font-weight="700" letter-spacing="-0.3">${escapeXml(card.title)}</text>
    <path d="M551 64 L560 64 L560 73 M559.5 64.5 L549 75" stroke="${t.muted}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />

    <!-- 2-line architectural summary -->
    <text x="24" y="106" fill="${t.subtext}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="13.2" font-weight="400">${escapeXml(card.line1)}</text>
    <text x="24" y="126" fill="${t.subtext}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="13.2" font-weight="400">${escapeXml(card.line2)}</text>

    <!-- Hairline divider -->
    <line x1="24" y1="143" x2="561" y2="143" stroke="${t.border}" stroke-width="1" />

    <!-- Tech Stack Tags -->
    ${tagNodes}
  </g>
  <rect x="0.5" y="0.5" width="584" height="201" rx="12" stroke="${t.border}" stroke-width="1" />
</svg>
`;
}

function buildSmoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function renderActivityWaveSvg(themeKey, weeklyTotals, totalContributions, syncedDate) {
  const t = THEMES[themeKey];
  const chartX = 56;
  const chartY = 62;
  const chartW = 1108;
  const chartH = 114;
  const baseY = chartY + chartH;

  const series = weeklyTotals.length > 1 ? weeklyTotals : [{ date: syncedDate, count: 0 }, { date: syncedDate, count: 0 }];
  const maxVal = Math.max(4, ...series.map((w) => w.count));
  const yMax = Math.ceil(maxVal / 5) * 5;

  let peakIdx = 0;
  for (let i = 1; i < series.length; i += 1) {
    if (series[i].count >= series[peakIdx].count) peakIdx = i;
  }

  const points = series.map((w, i) => {
    const x = chartX + (i / (series.length - 1)) * chartW;
    const ratio = w.count / yMax;
    const y = baseY - ratio * chartH;
    return { x, y, count: w.count, date: w.date };
  });

  const linePath = buildSmoothPath(points);
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${baseY.toFixed(1)} L ${points[0].x.toFixed(1)} ${baseY.toFixed(1)} Z`;

  // Horizontal grid lines (0, 50%, 100%)
  const yTicks = [0, Math.round(yMax / 2), yMax];
  const yGrid = yTicks
    .map((val) => {
      const y = baseY - (val / yMax) * chartH;
      return `
    <line x1="${chartX}" y1="${y.toFixed(1)}" x2="${chartX + chartW}" y2="${y.toFixed(1)}" stroke="${t.grid}" stroke-width="1" stroke-dasharray="3 4" />
    <text x="${chartX - 10}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" fill="${t.muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="10">${val}</text>`;
    })
    .join('');

  // Month labels along X-axis
  const monthLabels = [];
  let lastMonth = -1;
  for (let i = 0; i < series.length; i += 1) {
    const m = Number(series[i].date.slice(5, 7)) - 1;
    if (m !== lastMonth && i > 0 && i < series.length - 1) {
      lastMonth = m;
      const x = points[i].x;
      monthLabels.push(
        `<text x="${x.toFixed(1)}" y="${baseY + 18}" text-anchor="middle" fill="${t.muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="10.5">${MONTHS[m] || ''}</text>`
      );
    }
  }

  const peak = points[peakIdx];
  const last = points[points.length - 1];
  const peakNearTop = peak.y < 84;
  const peakPillX = peakNearTop
    ? (peak.x > chartX + chartW - 140 ? peak.x - 128 : peak.x + 12)
    : Math.min(chartX + chartW - 118, Math.max(chartX + 4, peak.x - 58));
  const peakPillY = peakNearTop ? Math.max(52, peak.y - 10) : Math.max(50, peak.y - 28);

  return `<svg width="1200" height="226" viewBox="0 0 1200 226" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="52-Week Contribution Momentum Graph for ${escapeXml(USERNAME)}">
  <style>
    @keyframes drawLine {
      from { stroke-dashoffset: 2400; }
      to { stroke-dashoffset: 0; }
    }
    @keyframes fadeArea {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @keyframes ping {
      0% { transform: scale(1); opacity: 0.8; }
      80% { transform: scale(2.4); opacity: 0; }
      100% { transform: scale(2.4); opacity: 0; }
    }
    .wave-line { stroke-dasharray: 2400; animation: drawLine 1.8s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
    .wave-area { animation: fadeArea 1.4s ease-out forwards; }
    .live-ping { transform-box: fill-box; transform-origin: center; animation: ping 2.4s ease-out infinite; }
    @media (prefers-reduced-motion: reduce) {
      .wave-line, .wave-area, .live-ping { animation: none; stroke-dashoffset: 0; }
    }
  </style>
  <defs>
    <linearGradient id="wave-stroke-${themeKey}" x1="56" y1="0" x2="1164" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.accent2}" />
      <stop offset="55%" stop-color="${t.accent}" />
      <stop offset="100%" stop-color="${t.emerald}" />
    </linearGradient>
    <linearGradient id="wave-fill-${themeKey}" x1="0" y1="62" x2="0" y2="176" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="${themeKey === 'dark' ? '0.32' : '0.22'}" />
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0.01" />
    </linearGradient>
    <clipPath id="wave-clip-${themeKey}">
      <rect x="${chartX}" y="${chartY - 4}" width="${chartW}" height="${chartH + 8}" />
    </clipPath>
  </defs>

  <rect x="0.5" y="0.5" width="1199" height="225" rx="12" fill="${t.bg}" stroke="${t.border}" stroke-width="1" />
  <rect x="1" y="1" width="1198" height="3" rx="1.5" fill="url(#wave-stroke-${themeKey})" />

  <text x="26" y="34" fill="${t.text}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="15" font-weight="700">52-Week Contribution Momentum</text>
  <text x="1174" y="33" text-anchor="end" fill="${t.subtext}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="11.5" font-weight="600">${formatNumber(totalContributions)} total contributions  ·  Weekly cadence</text>
  <line x1="26" y1="45" x2="1174" y2="45" stroke="${t.border}" stroke-width="1" />

  ${yGrid}

  <g clip-path="url(#wave-clip-${themeKey})">
    <path class="wave-area" d="${areaPath}" fill="url(#wave-fill-${themeKey})" />
    <path class="wave-line" d="${linePath}" stroke="url(#wave-stroke-${themeKey})" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none" />
  </g>

  <!-- Peak week marker -->
  <circle cx="${peak.x.toFixed(1)}" cy="${peak.y.toFixed(1)}" r="4.5" fill="${t.bg}" stroke="${t.accent}" stroke-width="2.5" />
  <rect x="${peakPillX.toFixed(1)}" y="${peakPillY.toFixed(1)}" width="116" height="20" rx="10" fill="${t.surface}" stroke="${t.border}" stroke-width="1" />
  <text x="${(peakPillX + 58).toFixed(1)}" y="${(peakPillY + 13.5).toFixed(1)}" text-anchor="middle" fill="${t.text}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="10.2" font-weight="600">Peak: ${peak.count} / week</text>

  <!-- Latest week live pulse dot -->
  <circle class="live-ping" cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="4" fill="${t.emerald}" />
  <circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="4" fill="${t.emerald}" />

  ${monthLabels.join('')}

  <text x="1174" y="213" text-anchor="end" fill="${t.muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="10">Live from GitHub GraphQL API  ·  Synced ${escapeXml(syncedDate)}</text>
</svg>
`;
}

function renderStatsSvg(themeKey, metrics, syncedDate) {
  const t = THEMES[themeKey];
  const cells = [
    { label: 'Contributions (1Y)', value: formatNumber(metrics.totalContributions), x: 24, y: 66, accent: t.accent },
    { label: 'Commits (1Y)', value: formatNumber(metrics.totalCommits), x: 184, y: 66, accent: t.accent2 },
    { label: 'Public Repos', value: formatNumber(metrics.publicRepos), x: 344, y: 66, accent: t.emerald },
    { label: 'Active Days (1Y)', value: formatNumber(metrics.activeDays), x: 24, y: 126, accent: t.accent },
    { label: 'Longest Streak', value: `${metrics.longestStreak} days`, x: 184, y: 126, accent: '#f59e0b' },
    { label: 'Pull Requests', value: formatNumber(metrics.totalPRs), x: 344, y: 126, accent: t.accent2 },
  ];

  const cellMarkup = cells
    .map(
      (c, i) => `
    <g style="animation: kpiIn 0.5s ${(i * 0.06).toFixed(2)}s ease-out both;">
      <rect x="${c.x}" y="${c.y - 9}" width="3" height="9" rx="1.5" fill="${c.accent}" />
      <text x="${c.x + 9}" y="${c.y}" fill="${t.muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="11" font-weight="500">${escapeXml(c.label)}</text>
      <text x="${c.x}" y="${c.y + 25}" fill="${t.text}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="22" font-weight="700">${escapeXml(c.value)}</text>
    </g>`
    )
    .join('');

  return `<svg width="495" height="195" viewBox="0 0 495 195" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="GitHub Activity Stats for ${escapeXml(USERNAME)}">
  <style>
    @keyframes kpiIn {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @media (prefers-reduced-motion: reduce) {
      g { animation: none !important; }
    }
  </style>
  <rect x="0.5" y="0.5" width="494" height="194" rx="12" fill="${t.bg}" stroke="${t.border}" stroke-width="1" />
  <rect x="1" y="1" width="493" height="3" rx="1.5" fill="${t.accent}" />

  <text x="24" y="34" fill="${t.text}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="15" font-weight="700">GitHub Activity Snapshot</text>
  <text x="471" y="33" text-anchor="end" fill="${t.muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="11" font-weight="600">@${escapeXml(USERNAME)}</text>
  <line x1="24" y1="45" x2="471" y2="45" stroke="${t.border}" stroke-width="1" />

  ${cellMarkup}

  <line x1="24" y1="166" x2="471" y2="166" stroke="${t.border}" stroke-width="1" />
  <text x="24" y="183" fill="${t.muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="10.5">Auto-updated daily via GitHub Actions</text>
  <text x="471" y="183" text-anchor="end" fill="${t.muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="10.5">Synced ${escapeXml(syncedDate)}</text>
</svg>
`;
}

function renderLanguagesSvg(themeKey, languages, syncedDate) {
  const t = THEMES[themeKey];
  const barX = 24;
  const barY = 58;
  const barWidth = 447;
  const barHeight = 10;

  let cursorX = barX;
  const segments = languages.map((lang) => {
    const segW = Math.min(barX + barWidth - cursorX, Math.max(2, (lang.percentage / 100) * barWidth));
    const rect = `<rect x="${cursorX.toFixed(2)}" y="${barY}" width="${segW.toFixed(2)}" height="${barHeight}" fill="${escapeXml(lang.color)}" />`;
    cursorX += segW;
    return rect;
  });

  const legendItems = languages.map((lang, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = col === 0 ? 24 : 256;
    const y = 92 + row * 19;
    return `
    <g>
      <circle cx="${x + 5}" cy="${y - 4}" r="4.5" fill="${escapeXml(lang.color)}" />
      <text x="${x + 17}" y="${y}" fill="${t.text}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="12" font-weight="600">${escapeXml(lang.name)}</text>
      <text x="${x + 210}" y="${y}" text-anchor="end" fill="${t.subtext}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="11.5">${lang.percentage.toFixed(1)}%</text>
    </g>`;
  });

  return `<svg width="495" height="195" viewBox="0 0 495 195" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Most Used Languages for ${escapeXml(USERNAME)}">
  <style>
    @keyframes barGrow {
      from { transform: scaleX(0); }
      to { transform: scaleX(1); }
    }
    .bar-fill { transform-origin: 24px 63px; animation: barGrow 1.1s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
    @media (prefers-reduced-motion: reduce) {
      .bar-fill { animation: none; }
    }
  </style>
  <defs>
    <clipPath id="lang-bar-clip-${themeKey}">
      <rect x="${barX}" y="${barY}" width="${barWidth}" height="${barHeight}" rx="5" />
    </clipPath>
  </defs>
  <rect x="0.5" y="0.5" width="494" height="194" rx="12" fill="${t.bg}" stroke="${t.border}" stroke-width="1" />
  <rect x="1" y="1" width="493" height="3" rx="1.5" fill="${t.accent2}" />

  <text x="24" y="34" fill="${t.text}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="15" font-weight="700">Language Distribution</text>
  <text x="471" y="33" text-anchor="end" fill="${t.muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="11" font-weight="600">Public Codebase</text>
  <line x1="24" y1="45" x2="471" y2="45" stroke="${t.border}" stroke-width="1" />

  <rect x="${barX}" y="${barY}" width="${barWidth}" height="${barHeight}" rx="5" fill="${t.barTrack}" />
  <g clip-path="url(#lang-bar-clip-${themeKey})">
    <g class="bar-fill">${segments.join('')}</g>
  </g>

  ${legendItems.join('')}

  <line x1="24" y1="166" x2="471" y2="166" stroke="${t.border}" stroke-width="1" />
  <text x="24" y="183" fill="${t.muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="10.5">Weighted by repository code bytes</text>
  <text x="471" y="183" text-anchor="end" fill="${t.muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="10.5">Synced ${escapeXml(syncedDate)}</text>
</svg>
`;
}

function buildRecentActivityMarkdown(repos) {
  const recent = repos
    .filter((r) => !EXCLUDED_FROM_RECENT_ACTIVITY.has(r.name.toLowerCase()))
    .sort((a, b) => new Date(b.pushedAt).getTime() - new Date(a.pushedAt).getTime())
    .slice(0, 6);

  const lines = [
    '| Repository | Primary Stack | Last Updated | Summary |',
    '| :--- | :--- | :--- | :--- |',
  ];

  for (const repo of recent) {
    const label = REPO_LABELS[repo.name] || repo.name;
    const lang = repo.primaryLanguage?.name || 'Multi-Stack';
    const pushed = formatShortDate(repo.pushedAt).replace(/-/g, '\u2011');
    const summary = (REPO_SUMMARIES[repo.name] || repo.description || 'Open-source software repository').replace(/\|/g, '\\|');
    lines.push(`| **[${label}](${repo.url})** | \`${lang}\` | \`${pushed}\` | ${summary} |`);
  }

  return lines.join('\n');
}

function replaceMarkedSection(markdown, markerName, newContent) {
  const startTag = `<!-- ${markerName}:START -->`;
  const endTag = `<!-- ${markerName}:END -->`;
  const startIdx = markdown.indexOf(startTag);
  const endIdx = markdown.indexOf(endTag);

  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error(`Missing or malformed marker pair: ${startTag} ... ${endTag}`);
  }

  return (
    markdown.slice(0, startIdx + startTag.length) +
    '\n' +
    newContent +
    '\n' +
    markdown.slice(endIdx)
  );
}

async function main() {
  if (!TOKEN) {
    throw new Error('Missing GitHub token. Set GITHUB_TOKEN or PROFILE_TOKEN to query the GitHub GraphQL API.');
  }

  const query = `
    query($login: String!) {
      user(login: $login) {
        followers { totalCount }
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
              }
            }
          }
          totalCommitContributions
          totalPullRequestContributions
          totalIssueContributions
          restrictedContributionsCount
        }
        repositories(first: 100, privacy: PUBLIC, ownerAffiliations: OWNER, orderBy: { field: PUSHED_AT, direction: DESC }) {
          totalCount
          nodes {
            name
            description
            url
            isFork
            stargazerCount
            forkCount
            pushedAt
            primaryLanguage { name color }
            languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
              edges {
                size
                node { name color }
              }
            }
          }
        }
      }
    }
  `;

  const data = await fetchGitHubGraphQL(query, { login: USERNAME });
  const user = data?.user;
  if (!user) {
    throw new Error(`GitHub user "${USERNAME}" not found.`);
  }

  const repos = user.repositories?.nodes || [];
  const calMetrics = computeCalendarMetrics(user.contributionsCollection?.contributionCalendar);
  const languages = computeLanguageBreakdown(repos);

  const metrics = {
    totalContributions: calMetrics.totalContributions,
    totalCommits: user.contributionsCollection?.totalCommitContributions || 0,
    totalPRs: user.contributionsCollection?.totalPullRequestContributions || 0,
    publicRepos: user.repositories?.totalCount || repos.length,
    activeDays: calMetrics.activeDays,
    longestStreak: calMetrics.longestStreak,
    currentStreak: calMetrics.currentStreak,
  };

  const now = new Date();
  const syncedDate = formatShortDate(now.toISOString());
  const syncedTimestamp = formatUtcTimestamp(now);

  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  for (const themeKey of ['dark', 'light']) {
    fs.writeFileSync(path.join(ASSETS_DIR, `banner-${themeKey}.svg`), renderBannerSvg(themeKey), 'utf8');
    fs.writeFileSync(
      path.join(ASSETS_DIR, `activity-wave-${themeKey}.svg`),
      renderActivityWaveSvg(themeKey, calMetrics.weeklyTotals, metrics.totalContributions, syncedDate),
      'utf8'
    );
    fs.writeFileSync(path.join(ASSETS_DIR, `github-stats-${themeKey}.svg`), renderStatsSvg(themeKey, metrics, syncedDate), 'utf8');
    fs.writeFileSync(path.join(ASSETS_DIR, `top-langs-${themeKey}.svg`), renderLanguagesSvg(themeKey, languages, syncedDate), 'utf8');

    for (const card of FLAGSHIP_CARDS) {
      fs.writeFileSync(
        path.join(ASSETS_DIR, `card-${card.id}-${themeKey}.svg`),
        renderProjectCardSvg(themeKey, card),
        'utf8'
      );
    }
  }

  if (fs.existsSync(README_PATH)) {
    let readme = fs.readFileSync(README_PATH, 'utf8');
    readme = replaceMarkedSection(readme, 'AUTO-ACTIVITY', buildRecentActivityMarkdown(repos));
    readme = replaceMarkedSection(
      readme,
      'AUTO-SYNC',
      `<sub>Auto-updated daily via GitHub Actions · Last synced: ${syncedTimestamp}</sub>`
    );
    fs.writeFileSync(README_PATH, readme, 'utf8');
  }

  console.log(`Updated animated SVG cards, Bento grid, momentum chart, and README.md for @${USERNAME} (${metrics.totalContributions} contributions, ${metrics.publicRepos} public repos).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
