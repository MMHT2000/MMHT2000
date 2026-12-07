#!/usr/bin/env node
/**
 * Auto-updating GitHub Profile README & SVG Metrics Generator
 * Repository: MMHT2000/MMHT2000
 *
 * Fetches live profile, contribution calendar, and repository language stats
 * from the GitHub GraphQL API, generates dark & light mode SVG cards under
 * assets/, and updates the auto-synced sections inside README.md.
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

// External third-party forks or utility/course-lab repos excluded from stats & recent activity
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

// Curated fallback descriptions for public repos whose GitHub description field is empty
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
    border: '#30363d',
    text: '#f0f6fc',
    subtext: '#9198a1',
    muted: '#6e7681',
    accent: '#38bdf8',
    accentSoft: '#1f2937',
    accentBorder: '#0284c7',
    grid: '#21262d',
    barTrack: '#21262d',
    pillBg: '#161b22',
    pillBorder: '#30363d',
  },
  light: {
    bg: '#ffffff',
    surface: '#f6f8fa',
    border: '#d0d7de',
    text: '#1f2328',
    subtext: '#57606a',
    muted: '#6e7781',
    accent: '#0284c7',
    accentSoft: '#f0f9ff',
    accentBorder: '#7dd3fc',
    grid: '#eaeef2',
    barTrack: '#eaeef2',
    pillBg: '#f6f8fa',
    pillBorder: '#d0d7de',
  },
};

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
  const days = [];
  for (const week of calendar?.weeks || []) {
    for (const day of week.contributionDays || []) {
      days.push(day);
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

  // Compute current streak (allowing today to still be 0 if yesterday had contributions)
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
    gridLines.push(`<line x1="${x}" y1="0" x2="${x}" y2="230" stroke="${t.grid}" stroke-width="1" />`);
  }
  for (let y = 38; y < 230; y += 48) {
    gridLines.push(`<line x1="0" y1="${y}" x2="1200" y2="${y}" stroke="${t.grid}" stroke-width="1" />`);
  }

  return `<svg width="1200" height="230" viewBox="0 0 1200 230" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="MD. Mohaiminul Haque — Software Engineer, Head of Content, Applied ML Builder">
  <defs>
    <clipPath id="banner-clip">
      <rect width="1200" height="230" rx="14" />
    </clipPath>
    <linearGradient id="accent-bar-${themeKey}" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.accent}" />
      <stop offset="55%" stop-color="#6366f1" />
      <stop offset="100%" stop-color="#0ea5e9" />
    </linearGradient>
    <radialGradient id="glow-${themeKey}" cx="88%" cy="18%" r="55%">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="${themeKey === 'dark' ? '0.16' : '0.12'}" />
      <stop offset="100%" stop-color="${t.bg}" stop-opacity="0" />
    </radialGradient>
  </defs>

  <g clip-path="url(#banner-clip)">
    <rect width="1200" height="230" fill="${t.bg}" />
    <g opacity="0.55">${gridLines.join('')}</g>
    <rect width="1200" height="230" fill="url(#glow-${themeKey})" />
    <rect x="0" y="0" width="1200" height="4" fill="url(#accent-bar-${themeKey})" />

    <!-- Eyebrow tag -->
    <rect x="48" y="32" width="286" height="26" rx="13" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1" />
    <circle cx="66" cy="45" r="4" fill="${t.accent}" />
    <text x="80" y="49.5" fill="${t.subtext}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="11.5" font-weight="600" letter-spacing="0.7">DHAKA, BANGLADESH  ·  @MMHT2000</text>

    <!-- Primary Display Name -->
    <text x="48" y="106" fill="${t.text}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="42" font-weight="800" letter-spacing="-0.8">MD. Mohaiminul Haque</text>

    <!-- Role Subtitle -->
    <text x="48" y="138" fill="${t.accent}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="18.5" font-weight="600">Software Engineer  ·  Head of Content  ·  Applied ML Builder</text>

    <!-- Grounding Meta Lines -->
    <text x="48" y="172" fill="${t.subtext}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="13.5" font-weight="500">B.Sc. CSE (Software Engineering) @ AIUB  ·  Founder @ DevMuse Studio</text>
    <text x="48" y="194" fill="${t.muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="13" font-weight="400">Head of Content @ Incredible Asia (150+ SEO Guides across 16+ Asian Countries)</text>

    <!-- Right-side Recognition Card -->
    <rect x="836" y="32" width="316" height="166" rx="10" fill="${t.surface}" stroke="${t.border}" stroke-width="1" />
    <text x="858" y="59" fill="${t.muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="10.5" font-weight="700" letter-spacing="1.2">RECOGNITION &amp; HONORS</text>
    <line x1="858" y1="69" x2="1130" y2="69" stroke="${t.border}" stroke-width="1" />

    <circle cx="864" cy="94" r="3.5" fill="${t.accent}" />
    <text x="877" y="98" fill="${t.text}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="12.5" font-weight="600">4th Place — SUST CSE Carnival 2026</text>

    <circle cx="864" cy="122" r="3.5" fill="#6366f1" />
    <text x="877" y="126" fill="${t.text}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="12.5" font-weight="600">EricssonEdge Academia 2026 (1 of 1,000)</text>

    <circle cx="864" cy="150" r="3.5" fill="#0ea5e9" />
    <text x="877" y="154" fill="${t.text}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="12.5" font-weight="600">Finalist — BUP CSE Fest 2026</text>

    <circle cx="864" cy="178" r="3.5" fill="#f59e0b" />
    <text x="877" y="182" fill="${t.text}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="12.5" font-weight="600">National Winner — RYZE 2025 (1 of 6)</text>
  </g>
  <rect x="0.5" y="0.5" width="1199" height="229" rx="14" stroke="${t.border}" stroke-width="1" />
</svg>
`;
}

function renderStatsSvg(themeKey, metrics, syncedDate) {
  const t = THEMES[themeKey];
  const cells = [
    { label: 'Contributions (1Y)', value: formatNumber(metrics.totalContributions), x: 24, y: 66 },
    { label: 'Commits (1Y)', value: formatNumber(metrics.totalCommits), x: 184, y: 66 },
    { label: 'Public Repos', value: formatNumber(metrics.publicRepos), x: 344, y: 66 },
    { label: 'Active Days (1Y)', value: formatNumber(metrics.activeDays), x: 24, y: 126 },
    { label: 'Longest Streak', value: `${metrics.longestStreak} days`, x: 184, y: 126 },
    { label: 'Pull Requests', value: formatNumber(metrics.totalPRs), x: 344, y: 126 },
  ];

  const cellMarkup = cells
    .map(
      (c) => `
    <g>
      <text x="${c.x}" y="${c.y}" fill="${t.muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="11" font-weight="500">${escapeXml(c.label)}</text>
      <text x="${c.x}" y="${c.y + 24}" fill="${t.text}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="22" font-weight="700">${escapeXml(c.value)}</text>
    </g>`
    )
    .join('');

  return `<svg width="495" height="195" viewBox="0 0 495 195" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="GitHub Activity Stats for ${escapeXml(USERNAME)}">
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
  <defs>
    <clipPath id="lang-bar-clip-${themeKey}">
      <rect x="${barX}" y="${barY}" width="${barWidth}" height="${barHeight}" rx="5" />
    </clipPath>
  </defs>
  <rect x="0.5" y="0.5" width="494" height="194" rx="12" fill="${t.bg}" stroke="${t.border}" stroke-width="1" />
  <rect x="1" y="1" width="493" height="3" rx="1.5" fill="#6366f1" />

  <text x="24" y="34" fill="${t.text}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="15" font-weight="700">Language Distribution</text>
  <text x="471" y="33" text-anchor="end" fill="${t.muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="11" font-weight="600">Public Codebase</text>
  <line x1="24" y1="45" x2="471" y2="45" stroke="${t.border}" stroke-width="1" />

  <rect x="${barX}" y="${barY}" width="${barWidth}" height="${barHeight}" rx="5" fill="${t.barTrack}" />
  <g clip-path="url(#lang-bar-clip-${themeKey})">
    ${segments.join('')}
  </g>

  ${legendItems.join('')}

  <line x1="24" y1="166" x2="471" y2="166" stroke="${t.border}" stroke-width="1" />
  <text x="24" y="183" fill="${t.muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="10.5">Weighted by repository code bytes</text>
  <text x="471" y="183" text-anchor="end" fill="${t.muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="10.5">Synced ${escapeXml(syncedDate)}</text>
</svg>
`;
}

const REPO_LABELS = {
  'Fusel-A-Fuel-Supply-Intelligence-and-Resilience-Platform': 'Fusel',
  'CG-Project-AIUB-KLCC-Seprated': 'KLCC-CG-Simulation',
};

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
  fs.writeFileSync(path.join(ASSETS_DIR, 'banner-dark.svg'), renderBannerSvg('dark'), 'utf8');
  fs.writeFileSync(path.join(ASSETS_DIR, 'banner-light.svg'), renderBannerSvg('light'), 'utf8');
  fs.writeFileSync(path.join(ASSETS_DIR, 'github-stats-dark.svg'), renderStatsSvg('dark', metrics, syncedDate), 'utf8');
  fs.writeFileSync(path.join(ASSETS_DIR, 'github-stats-light.svg'), renderStatsSvg('light', metrics, syncedDate), 'utf8');
  fs.writeFileSync(path.join(ASSETS_DIR, 'top-langs-dark.svg'), renderLanguagesSvg('dark', languages, syncedDate), 'utf8');
  fs.writeFileSync(path.join(ASSETS_DIR, 'top-langs-light.svg'), renderLanguagesSvg('light', languages, syncedDate), 'utf8');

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

  console.log(`Updated SVG cards and README.md for @${USERNAME} (${metrics.totalContributions} contributions, ${metrics.publicRepos} public repos).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
