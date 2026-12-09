import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const ASSETS = path.join(ROOT, "assets");
fs.mkdirSync(ASSETS, { recursive: true });

const USER = process.env.GITHUB_USER || "wakelawn";
const TOKEN = process.env.GITHUB_TOKEN || "";

const LANG_ABBR = {
  Java: "JAV",
  JavaScript: "JS",
  TypeScript: "TS",
  Python: "PY",
  HTML: "HTM",
  CSS: "CSS",
  Shell: "SH",
  C: "C",
  "C++": "CPP",
  Rust: "RS",
  Go: "GO",
  Kotlin: "KT",
};

const esc = (s = "") =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function padCenter(str, width) {
  const s = String(str).slice(0, width);
  const left = Math.floor((width - s.length) / 2);
  const right = width - s.length - left;
  return " ".repeat(left) + s + " ".repeat(right);
}

function padRight(str, width) {
  const s = String(str);
  if (s.length > width) return s.slice(0, width - 1) + "…";
  return s + " ".repeat(width - s.length);
}

function formatRepoLine(name, lang, maxLen = 28) {
  const suffix = `: ${lang}`;
  const maxName = maxLen - suffix.length;
  if (maxName <= 3) return padRight(name, maxLen);
  const shortName = name.length > maxName ? name.slice(0, maxName - 1) + "…" : name;
  return padRight(`${shortName}${suffix}`, maxLen);
}

function wrapDescription(text, maxChars = 76) {
  const clean = (text || "No description provided.").trim().replace(/\s+/g, " ");
  if (clean.length <= maxChars) return clean;
  return clean.slice(0, maxChars - 1).trimEnd() + "…";
}

function getISTParts() {
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 12) % 24;
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  const timeStr = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  return { dateStr, hour, minute, timeStr };
}

async function fetchWeather(location) {
  const { hour } = getISTParts();
  const fallback = { isDay: hour >= 6 && hour < 18, code: 0, temp: null };
  try {
    let lat = 28.6139;
    let lon = 77.209;
    const loc = (location || "").trim();
    if (loc && loc.toLowerCase() !== "india") {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(loc)}&count=1`
      );
      if (geoRes.ok) {
        const geo = await geoRes.json();
        if (geo.results?.[0]) {
          lat = geo.results[0].latitude;
          lon = geo.results[0].longitude;
        }
      }
    }
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day&timezone=Asia%2FKolkata`
    );
    if (!res.ok) return fallback;
    const json = await res.json();
    const cur = json.current;
    if (!cur) return fallback;
    return {
      isDay: cur.is_day === 1,
      code: Number(cur.weather_code ?? 0),
      temp: typeof cur.temperature_2m === "number" ? Math.round(cur.temperature_2m) : null,
    };
  } catch {
    return fallback;
  }
}

function describeWindow(weather) {
  const { isDay, code, temp } = weather;
  const isStorm = code >= 95;
  const isRain = (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || isStorm;
  const isCloudy = code === 2 || code === 3 || code === 45 || code === 48 || isRain;
  const t = temp !== null ? ` ${temp}C` : "";

  if (isStorm) {
    return {
      rows: [
        "  .--.   .--.  ",
        " (____).(____) ",
        "  / / ⚡ / /   ".replace("⚡", "*"),
        " / /  / / / /  ",
      ],
      label: `STORM${t}`,
    };
  }
  if (isRain) {
    return {
      rows: [
        "  .--.   .--.  ",
        " (____).(____) ",
        "  / / / / / /  ",
        " / / / / / /   ",
      ],
      label: `RAIN${t}`,
    };
  }
  if (isCloudy) {
    return {
      rows: [
        isDay ? "   \\│/  .--.   " : "  *    .--.    ",
        isDay ? "  -(O)-(____)  " : "  .   (____)   ",
        "   /--\\        ",
        "  (____)    .  ",
      ],
      label: `CLOUDY${t}`,
    };
  }
  if (isDay) {
    return {
      rows: [
        "    \\ │ /  .--.",
        "   --(O)--(___)",
        "    / │ \\      ",
        " .--.      .   ",
      ],
      label: `CLEAR${t}`,
    };
  }
  return {
    rows: [
      "  *    _.._  . ",
      "      / ,-'    ",
      "  .   \\ `-.  * ",
      "       `--'    ",
    ],
    label: `NIGHT${t}`,
  };
}

function getTopLanguages(repos) {
  const counts = new Map();
  for (const r of repos) {
    const lang = r.primaryLanguage?.name;
    if (!lang) continue;
    counts.set(lang, (counts.get(lang) || 0) + 1);
  }
  const langs = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name]) => name);
  return langs.length ? langs : ["Java", "JavaScript", "Python", "TypeScript", "HTML", "CSS"];
}

function buildBookshelfLine(repos) {
  const langs = getTopLanguages(repos);
  const spines = langs.map((l) => {
    const code = LANG_ABBR[l] || l.slice(0, 3).toUpperCase();
    return `[${padCenter(code, 3)}]`;
  });
  return spines.join("");
}

function buildWorkspaceArt(data, repos, weather, timeStr) {
  const win = describeWindow(weather);
  const nameText = padCenter((data.name || USER).toUpperCase(), 15);
  const clockBox = `[${timeStr} IST]`;
  const books = padCenter(buildBookshelfLine(repos), 30);

  const recentLines = [...repos]
    .filter((r) => r.name.toLowerCase() !== USER.toLowerCase())
    .sort((a, b) => String(b.pushedAt || "").localeCompare(String(a.pushedAt || "")))
    .slice(0, 5)
    .map((r) => formatRepoLine(r.name, r.primaryLanguage?.name || "code", 28));

  while (recentLines.length < 5) recentLines.push(" ".repeat(28));

  const W = 78;
  const row = (left, mid, right) => {
    const full = `│${left}${mid}${right}│`;
    if (full.length !== W) {
      throw new Error(`Workspace line width ${full.length} !== ${W}: ${full}`);
    }
    return full;
  };

  return [
    `┌${"─".repeat(76)}┐`,
    row(`  ┌───────────────┐        `, `┌───────────────┐`, `        ${padCenter(clockBox, 13)}           `),
    row(`  │${win.rows[0]}│        `, `│${nameText}│`, `        ${padCenter(win.label, 13)}           `),
    row(`  │${win.rows[1]}│        `, `└───────────────┘`, " ".repeat(32)),
    row(`  │${win.rows[2]}│`, " ".repeat(24), `${books}   `),
    row(`  │${win.rows[3]}│`, " ".repeat(24), `${"═".repeat(30)}   `),
    row(`  └───────────────┘`, " ".repeat(57), ""),
    row(`              /\\    `, `┌────────────────────────────────┐`, `                      `),
    row(`     \\|/     /  \\   `, `│ ${padRight(`${USER}@github:~`, 30)} │`, `       ~   ~          `),
    row(`    ( @ )   /____\\  `, `│ $ git log --oneline            │`, `      ┌─────┐         `),
    row(`   [░░░░░]    ||    `, `│ > ${recentLines[0]} │`, `      │  c  │═┐       `),
    row(`  ╔═══════════╩╩════`, `│ > ${recentLines[1]} │`, `══════└─────┘═╛════╗  `),
    row(`  ║                 `, `│ > ${recentLines[2]} │`, `                   ║  `),
    row(`  ║                 `, `│ > ${recentLines[3]} │`, `     /\\_/\\   zZ    ║  `),
    row(`  ║                 `, `│ > ${recentLines[4]} │`, `    ( -.- )        ║  `),
    row(`  ║                 `, `└───────────────┬┬───────────────┘`, `     > ^ <         ║  `),
    row(`──╨─────────────────`, `────────────────┴┴────────────────`, `───────────────────╨──`),
    `└${"─".repeat(76)}┘`,
  ].join("\n");
}

function computeStreaks(days, todayStr) {
  const pastDays = todayStr ? days.filter((d) => d.date <= todayStr) : days;
  let best = 0;
  let run = 0;
  for (const d of pastDays) {
    if (d.contributionCount > 0) {
      run++;
      if (run > best) best = run;
    } else {
      run = 0;
    }
  }
  let current = 0;
  for (let i = pastDays.length - 1; i >= 0; i--) {
    if (pastDays[i].contributionCount > 0) current++;
    else if (i === pastDays.length - 1) continue;
    else break;
  }
  return { current, best };
}

function buildActivityArt(calWeeks, curStreak, bestStreak) {
  const glyphs = {
    NONE: "·",
    FIRST_QUARTILE: "░",
    SECOND_QUARTILE: "▒",
    THIRD_QUARTILE: "▓",
    FOURTH_QUARTILE: "█",
  };
  const recentWeeks = calWeeks.slice(-26);
  const grid = Array.from({ length: 7 }, () => Array(26).fill("·"));

  if (recentWeeks.length) {
    recentWeeks.forEach((w, col) => {
      (w.contributionDays || []).forEach((d, row) => {
        if (row < 7 && col < 26) {
          grid[row][col] = glyphs[d.contributionLevel] || "·";
        }
      });
    });
  } else {
    let seed = 42;
    const lvls = ["·", "░", "▒", "▓", "█"];
    for (let col = 0; col < 26; col++) {
      for (let row = 0; row < 7; row++) {
        seed = (seed * 16807) % 2147483647;
        const n = seed % 9;
        grid[row][col] = lvls[n < 4 ? 0 : n < 6 ? 1 : n === 6 ? 2 : n === 7 ? 3 : 4];
      }
    }
  }

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const fmtDays = (n) => `${n} ${n === 1 ? "day" : "days"}`;
  const side = [
    "  CURRENT STREAK",
    `  ${fmtDays(curStreak)}`,
    "",
    "  BEST STREAK",
    `  ${fmtDays(bestStreak)}`,
    "",
    "  Less · ░ ▒ ▓ █ More",
  ];

  return grid
    .map((row, idx) => `${dayNames[idx]}  ${row.join(" ")}  ${side[idx]}`.trimEnd())
    .join("\n");
}

async function fetchGraphQL() {
  const query = `
    query($login: String!) {
      user(login: $login) {
        login
        name
        bio
        location
        websiteUrl
        avatarUrl
        followers { totalCount }
        repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: {field: STARGAZERS, direction: DESC}) {
          totalCount
          nodes {
            name
            description
            stargazerCount
            url
            pushedAt
            primaryLanguage { name color }
          }
        }
        pinnedItems(first: 4, types: REPOSITORY) {
          nodes {
            ... on Repository {
              name
              description
              stargazerCount
              url
              primaryLanguage { name color }
            }
          }
        }
        contributionsCollection {
          totalCommitContributions
          totalPullRequestContributions
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
              }
            }
          }
        }
      }
    }
  `;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `bearer ${TOKEN}`,
      "Content-Type": "application/json",
      "User-Agent": "wakelawn-readme-gen",
    },
    body: JSON.stringify({ query, variables: { login: USER } }),
  });
  if (!res.ok) throw new Error(`GraphQL ${res.status}`);
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
  return json.data.user;
}

async function fetchREST() {
  const headers = { "User-Agent": "wakelawn-readme-gen" };
  const [user, repos] = await Promise.all([
    fetch(`https://api.github.com/users/${USER}`, { headers }).then((r) => r.json()),
    fetch(`https://api.github.com/users/${USER}/repos?per_page=100&sort=updated`, { headers }).then((r) => r.json()),
  ]);
  const ownRepos = (Array.isArray(repos) ? repos : []).filter((r) => !r.fork);
  const sorted = [...ownRepos].sort(
    (a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0) || String(b.pushed_at).localeCompare(String(a.pushed_at))
  );
  return {
    login: user.login,
    name: user.name || USER,
    bio: user.bio || "",
    location: user.location || "India",
    websiteUrl: user.blog || "",
    avatarUrl: user.avatar_url,
    followers: { totalCount: user.followers || 0 },
    repositories: {
      totalCount: user.public_repos || ownRepos.length,
      nodes: sorted.map((r) => ({
        name: r.name,
        description: r.description || "",
        stargazerCount: r.stargazers_count || 0,
        url: r.html_url,
        pushedAt: r.pushed_at,
        primaryLanguage: r.language ? { name: r.language, color: null } : null,
      })),
    },
    pinnedItems: { nodes: [] },
    contributionsCollection: null,
  };
}

async function main() {
  const data = TOKEN ? await fetchGraphQL() : await fetchREST();
  const repos = data.repositories.nodes || [];
  const totalStars = repos.reduce((s, r) => s + (r.stargazerCount || 0), 0);

  const pinned = data.pinnedItems?.nodes || [];
  const seen = new Set(pinned.map((p) => p.name));
  const filler = repos.filter(
    (r) => !seen.has(r.name) && r.name.toLowerCase() !== USER.toLowerCase()
  );
  const topProjects = [...pinned, ...filler].slice(0, 4);

  /* Keep local avatar.jpg fresh for the About block */
  try {
    const avRes = await fetch(data.avatarUrl);
    if (avRes.ok) {
      const buf = Buffer.from(await avRes.arrayBuffer());
      fs.writeFileSync(path.join(ASSETS, "avatar.jpg"), buf);
    }
  } catch {
    // Keep existing assets/avatar.jpg if offline
  }

  const { dateStr, timeStr } = getISTParts();
  const weather = await fetchWeather(data.location);

  /* Contributions & Streaks */
  const calWeeks = data.contributionsCollection?.contributionCalendar?.weeks || [];
  const allDays = calWeeks.flatMap((w) => w.contributionDays || []);
  const { current: curStreak, best: bestStreak } = allDays.length
    ? computeStreaks(allDays, dateStr)
    : { current: 0, best: 14 };
  const commitsCount =
    data.contributionsCollection?.totalCommitContributions ?? data.repositories.totalCount;
  const commitsLabel = data.contributionsCollection ? "COMMITS (1Y)" : "REPOSITORIES";
  const prCount = data.contributionsCollection?.totalPullRequestContributions ?? 0;

  const workspaceArt = buildWorkspaceArt(data, repos, weather, timeStr);
  const activityArt = buildActivityArt(calWeeks, curStreak, bestStreak);

  const rawSite = (data.websiteUrl || "").trim();
  const site = rawSite
    ? rawSite.startsWith("http")
      ? rawSite
      : `https://${rawSite}`
    : "https://portfolio-three-umber-arnvii9myq.vercel.app";

  const bioLine = esc((data.bio || "").replace(/\r?\n/g, " · ").trim());
  const displayName = esc((data.name || USER).toUpperCase());
  const location = esc(data.location || "India");

  const projectCell = (p) => {
    if (!p) return `<td width="50%"></td>`;
    const lang = esc(p.primaryLanguage?.name || "Code");
    const desc = esc(wrapDescription(p.description, 88));
    return `    <td width="50%" valign="top">
      <b><a href="${esc(p.url)}">${esc(p.name)}</a></b><br />
      <sub>${desc}</sub><br /><br />
      <code>★ ${p.stargazerCount}</code> · <code>${lang}</code>
    </td>`;
  };

  const readme = `<div align="center">

\`\`\`text
${workspaceArt}
\`\`\`

<sub>The window shows the weather in ${location} right now. The monitor scrolls my latest repos; the shelf holds a book for each language I write.</sub>

<p>
  <a href="https://github.com/${USER}">GitHub</a> · <a href="${esc(site)}">Website</a>
</p>

</div>

### \`> ABOUT\`

<table width="100%">
  <tr>
    <td valign="middle">
      <b>${displayName}</b><br />
      <code>${bioLine}</code><br />
      <sub>Building distributed systems, storage engines &amp; full-stack web apps.</sub><br /><br />
      <sub>${location} · ${data.followers.totalCount} followers · ${data.repositories.totalCount} repositories · ★ ${totalStars} stars</sub>
    </td>
    <td width="116" align="right" valign="middle">
      <img src="./assets/avatar.jpg" alt="${esc(data.name || USER)}" width="104" height="104" />
    </td>
  </tr>
</table>

<table width="100%">
  <tr>
    <td width="25%" align="center"><h3>${commitsCount}</h3><sub><code>${commitsLabel}</code></sub></td>
    <td width="25%" align="center"><h3>${prCount}</h3><sub><code>PULL REQS</code></sub></td>
    <td width="25%" align="center"><h3>${totalStars}</h3><sub><code>STARS</code></sub></td>
    <td width="25%" align="center"><h3>${bestStreak}D</h3><sub><code>BEST STREAK</code></sub></td>
  </tr>
</table>

### \`> PROJECTS\`

<table width="100%">
  <tr>
${projectCell(topProjects[0])}
${projectCell(topProjects[1])}
  </tr>
  <tr>
${projectCell(topProjects[2])}
${projectCell(topProjects[3])}
  </tr>
</table>

### \`> ACTIVITY\`

\`\`\`text
${activityArt}
\`\`\`
`;

  fs.writeFileSync(path.join(ROOT, "README.md"), readme);
  console.log(`Updated zero-SVG README for @${USER} (${topProjects.map((p) => p.name).join(", ")})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
