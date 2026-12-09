import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const ASSETS = path.join(ROOT, "assets");
fs.mkdirSync(ASSETS, { recursive: true });

const USER = process.env.GITHUB_USER || "wakelawn";
const TOKEN = process.env.GITHUB_TOKEN || "";

const LANG_COLORS = {
  Java: "#b07219",
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  Python: "#3572A5",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Shell: "#89e051",
  C: "#555555",
  "C++": "#f34b7d",
  Rust: "#dea584",
  Go: "#00ADD8",
};

const esc = (s = "") =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function formatRepoLine(name, lang, maxLen = 29) {
  const suffix = `: ${lang}`;
  const maxName = maxLen - suffix.length;
  if (maxName <= 3) return name.slice(0, maxLen);
  const shortName = name.length > maxName ? name.slice(0, maxName - 1) + "…" : name;
  return `${shortName}${suffix}`;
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
  return { dateStr, hour, minute };
}

async function fetchWeather(location) {
  const { hour } = getISTParts();
  const fallback = { isDay: hour >= 6 && hour < 18, code: 0 };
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
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=weather_code,is_day&timezone=Asia%2FKolkata`
    );
    if (!res.ok) return fallback;
    const json = await res.json();
    const cur = json.current;
    if (!cur) return fallback;
    return { isDay: cur.is_day === 1, code: Number(cur.weather_code ?? 0) };
  } catch {
    return fallback;
  }
}

function renderWindowScene(weather) {
  const { isDay, code } = weather;
  const isStorm = code >= 95;
  const isRain = (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || isStorm;
  const isCloudy = code === 2 || code === 3 || code === 45 || code === 48 || isRain;

  let sky = isDay ? "#58a6ff" : "#0c1428";
  if (isRain) sky = isDay ? "#3b4d63" : "#0a101f";
  else if (isCloudy) sky = isDay ? "#6e8ca8" : "#111b33";

  const elements = [`<rect x="48" y="62" width="144" height="98" fill="${sky}"/>`];

  if (isDay) {
    if (!isRain) {
      elements.push(`<rect x="138" y="76" width="24" height="24" fill="${isCloudy ? "#d9b752" : "#f2cc60"}"/>`);
    }
  } else {
    // Night stars and crescent-style pixel moon
    elements.push(
      `<rect x="64" y="74" width="4" height="4" fill="#f0f6fc"/>`,
      `<rect x="92" y="132" width="4" height="4" fill="#f2cc60"/>`,
      `<rect x="172" y="122" width="4" height="4" fill="#f0f6fc"/>`,
      `<rect x="140" y="74" width="22" height="22" fill="#eae1d3"/>`,
      `<rect x="148" y="74" width="14" height="14" fill="${sky}"/>`
    );
  }

  if (isCloudy || isDay) {
    const cloudColor = isRain ? "#8b949e" : isDay ? "#f0f6fc" : "#48566a";
    elements.push(`<rect x="72" y="84" width="32" height="12" fill="${cloudColor}"/>`);
    if (isCloudy) {
      elements.push(`<rect x="128" y="92" width="38" height="12" fill="${cloudColor}"/>`);
    }
  }

  if (isRain) {
    elements.push(
      `<rect x="78" y="104" width="4" height="10" fill="#79c0ff"/>`,
      `<rect x="94" y="118" width="4" height="10" fill="#79c0ff"/>`,
      `<rect x="136" y="110" width="4" height="10" fill="#79c0ff"/>`,
      `<rect x="154" y="126" width="4" height="10" fill="#79c0ff"/>`
    );
  }
  if (isStorm) {
    elements.push(
      `<rect x="144" y="104" width="6" height="10" fill="#f2cc60"/>`,
      `<rect x="140" y="114" width="6" height="10" fill="#f2cc60"/>`
    );
  }

  return elements.join("");
}

function renderClockHands(hour, minute) {
  const minAngle = (minute / 60) * 2 * Math.PI - Math.PI / 2;
  const hourAngle = (((hour % 12) + minute / 60) / 12) * 2 * Math.PI - Math.PI / 2;
  const hx = (776 + Math.cos(hourAngle) * 11).toFixed(1);
  const hy = (70 + Math.sin(hourAngle) * 11).toFixed(1);
  const mx = (776 + Math.cos(minAngle) * 16).toFixed(1);
  const my = (70 + Math.sin(minAngle) * 16).toFixed(1);
  return `<line x1="776" y1="70" x2="${hx}" y2="${hy}" stroke="#141923" stroke-width="3" stroke-linecap="square"/><line x1="776" y1="70" x2="${mx}" y2="${my}" stroke="#141923" stroke-width="2" stroke-linecap="square"/><rect x="774" y="68" width="4" height="4" fill="#141923"/>`;
}

function renderBookshelf(repos) {
  const counts = new Map();
  for (const r of repos) {
    const lang = r.primaryLanguage?.name;
    if (!lang) continue;
    const prev = counts.get(lang) || { count: 0, color: r.primaryLanguage.color || LANG_COLORS[lang] || "#8b949e" };
    prev.count += 1;
    counts.set(lang, prev);
  }
  const topLangs = [...counts.entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 6)
    .map(([, info]) => info.color);

  const fallback = ["#f89820", "#f1e05a", "#3572A5", "#68a063", "#3178c6", "#e34c26"];
  const colors = topLangs.length ? topLangs : fallback;
  const heights = [36, 40, 34, 42, 36, 32];
  const widths = [18, 20, 18, 20, 18, 18];
  let x = 676;
  return colors
    .map((color, i) => {
      const h = heights[i % heights.length];
      const w = widths[i % widths.length];
      const y = 164 - h;
      const rect = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`;
      x += w + 4;
      return rect;
    })
    .join("");
}

function wrapText(text, maxChars = 36) {
  const words = (text || "No description provided.").trim().split(/\s+/);
  const lines = ["", ""];
  let idx = 0;
  for (const w of words) {
    if ((lines[idx] + " " + w).trim().length <= maxChars) {
      lines[idx] = (lines[idx] + " " + w).trim();
    } else if (idx === 0) {
      idx = 1;
      lines[idx] = w;
    } else {
      lines[1] = lines[1].slice(0, maxChars - 1) + "…";
      break;
    }
  }
  return lines;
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
    else if (i === pastDays.length - 1) continue; // today may have 0 commits yet
    else break;
  }
  return { current, best };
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
      totalCount: user.public_repos || repos.length,
      nodes: sorted.map((r) => ({
        name: r.name,
        description: r.description || "",
        stargazerCount: r.stargazers_count || 0,
        url: r.html_url,
        pushedAt: r.pushed_at,
        primaryLanguage: r.language
          ? { name: r.language, color: LANG_COLORS[r.language] || "#8b949e" }
          : null,
      })),
    },
    pinnedItems: { nodes: [] },
    contributionsCollection: null,
  };
}

function makeIdenticon(seedStr, fg, bg) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const rects = [`<rect x="18" y="20" width="64" height="64" rx="8" fill="${bg}"/>`];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 3; c++) {
      h = Math.imul(h ^ (r * 7 + c), 16777619);
      if ((h >>> 0) % 2 === 0) {
        rects.push(`<rect x="${25 + c * 10}" y="${27 + r * 10}" width="10" height="10" fill="${fg}"/>`);
        if (c < 2) {
          rects.push(`<rect x="${25 + (4 - c) * 10}" y="${27 + r * 10}" width="10" height="10" fill="${fg}"/>`);
        }
      }
    }
  }
  return rects.join("\n  ");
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

  /* Avatar base64 */
  let avatarB64 = "";
  let avatarMime = "image/jpeg";
  try {
    const avRes = await fetch(data.avatarUrl);
    if (avRes.ok) {
      avatarMime = avRes.headers.get("content-type")?.split(";")[0] || "image/jpeg";
      const buf = Buffer.from(await avRes.arrayBuffer());
      avatarB64 = buf.toString("base64");
    }
  } catch {
    const fallbackPath = path.join(ASSETS, "avatar.jpg");
    if (fs.existsSync(fallbackPath)) {
      avatarB64 = fs.readFileSync(fallbackPath).toString("base64");
    }
  }

  const { dateStr, hour, minute } = getISTParts();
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

  /* Recent repos for monitor in banner.svg */
  const recentLines = [...repos]
    .filter((r) => r.name.toLowerCase() !== USER.toLowerCase())
    .sort((a, b) => String(b.pushedAt || "").localeCompare(String(a.pushedAt || "")))
    .slice(0, 5)
    .map((r) => formatRepoLine(r.name, r.primaryLanguage?.name || "code", 29));

  const bannerSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 360" width="880" height="360" shape-rendering="crispEdges">
  <defs><clipPath id="screenClip"><rect x="332" y="138" width="216" height="114"/></clipPath></defs>
  <rect width="880" height="304" fill="#141923"/>
  <g opacity="0.25">
    <rect x="44" width="44" height="304" fill="#1b2230"/><rect x="132" width="44" height="304" fill="#1b2230"/>
    <rect x="220" width="44" height="304" fill="#1b2230"/><rect x="308" width="44" height="304" fill="#1b2230"/>
    <rect x="396" width="44" height="304" fill="#1b2230"/><rect x="484" width="44" height="304" fill="#1b2230"/>
    <rect x="572" width="44" height="304" fill="#1b2230"/><rect x="660" width="44" height="304" fill="#1b2230"/>
    <rect x="748" width="44" height="304" fill="#1b2230"/><rect x="836" width="44" height="304" fill="#1b2230"/>
  </g>
  <rect y="304" width="880" height="56" fill="#3a2819"/><rect y="304" width="880" height="4" fill="#4f3723"/>
  <rect x="40" y="54" width="160" height="114" fill="#4f3622"/>${renderWindowScene(weather)}
  <rect x="117" y="62" width="6" height="98" fill="#3a2819"/><rect x="48" y="108" width="144" height="6" fill="#3a2819"/>
  <rect x="32" y="168" width="176" height="8" fill="#5e412a"/>
  <rect x="330" y="42" width="220" height="44" fill="#d8cfc0"/><rect x="334" y="46" width="212" height="36" fill="#eae1d3"/>
  <text x="440" y="71" text-anchor="middle" font-family="ui-monospace, monospace" font-size="22" font-weight="700" letter-spacing="4" fill="#141923">${esc((data.name || USER).toUpperCase())}</text>
  <circle cx="776" cy="70" r="26" fill="#d8cfc0"/><circle cx="776" cy="70" r="22" fill="#eae1d3"/>
  ${renderClockHands(hour, minute)}
  <rect x="650" y="164" width="186" height="8" fill="#5e412a"/><rect x="650" y="238" width="186" height="8" fill="#5e412a"/>
  ${renderBookshelf(repos)}
  <rect x="128" y="266" width="34" height="38" fill="#8c5432"/><rect x="124" y="262" width="42" height="6" fill="#a66740"/>
  <rect x="142" y="216" width="6" height="46" fill="#238636"/><rect x="122" y="234" width="20" height="8" fill="#2ea043"/>
  <rect x="148" y="224" width="22" height="8" fill="#3fb950"/><rect x="126" y="214" width="18" height="8" fill="#3fb950"/>
  <rect x="242" y="256" width="396" height="12" fill="#6e4b30"/><rect x="260" y="268" width="14" height="36" fill="#4f3622"/><rect x="606" y="268" width="14" height="36" fill="#4f3622"/>
  <rect x="264" y="248" width="36" height="8" fill="#30363d"/><rect x="279" y="196" width="6" height="52" fill="#484f58"/><polygon points="256,196 308,196 298,166 266,166" fill="#d29922"/>
  <rect x="324" y="130" width="232" height="126" fill="#21262d"/><rect x="332" y="138" width="216" height="114" fill="#0d1117"/>
  <g clip-path="url(#screenClip)" font-family="ui-monospace, monospace" font-size="10">
    <text x="340" y="156" fill="#8b949e">${esc(USER)}@github:~</text>
    <text x="340" y="172" fill="#f0f6fc">$ git log --oneline</text>
    ${recentLines.map((l, i) => `<text x="340" y="${190 + i * 14}" fill="${i === 4 ? "#7ee787" : "#3fb950"}">${esc(l)}</text>`).join("\n    ")}
  </g>
  <rect x="564" y="234" width="20" height="22" fill="#eae1d3"/><rect x="584" y="238" width="6" height="12" fill="#d8cfc0"/>
  <rect x="412" y="216" width="52" height="48" fill="#2d333b"/><rect x="434" y="264" width="8" height="40" fill="#21262d"/>
  <rect x="700" y="286" width="44" height="18" fill="#d29922"/><rect x="734" y="274" width="16" height="16" fill="#d29922"/>
  <rect x="734" y="268" width="4" height="6" fill="#d29922"/><rect x="746" y="268" width="4" height="6" fill="#d29922"/>
  <rect x="678" y="294" width="22" height="6" fill="#b07d19"/><text x="762" y="264" font-family="ui-monospace, monospace" font-size="12" fill="#8b949e">z</text>
</svg>`;

  const rawBio = (data.bio || "").replace(/\r?\n/g, " · ").trim();
  const bioLine = esc(rawBio.length > 86 ? rawBio.slice(0, 85) + "…" : rawBio);
  const aboutSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 156" width="880" height="156">
  <rect x="1" y="1" width="878" height="154" rx="10" fill="#0d1117" stroke="#30363d" stroke-width="1.5"/>
  <text x="28" y="34" font-family="ui-monospace, monospace" font-size="13" font-weight="700" letter-spacing="1.5" fill="#3fb950">&gt; ABOUT</text>
  <text x="28" y="64" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif" font-size="22" font-weight="800" fill="#f0f6fc">${esc((data.name || USER).toUpperCase())}</text>
  <text x="28" y="92" font-family="ui-monospace, monospace" font-size="13" fill="#c9d1d9">${bioLine}</text>
  <text x="28" y="114" font-family="ui-monospace, monospace" font-size="12" fill="#8b949e">Building distributed systems, storage engines &amp; full-stack web apps.</text>
  <text x="28" y="136" font-family="ui-monospace, monospace" font-size="12" fill="#8b949e">${esc(data.location || "India")}  ·  ${data.followers.totalCount} followers  ·  ${data.repositories.totalCount} repositories  ·  ★ ${totalStars} stars</text>
  <rect x="746" y="22" width="108" height="108" rx="6" fill="#161b22" stroke="#f0f6fc" stroke-width="2"/>
  ${avatarB64 ? `<image href="data:${avatarMime};base64,${avatarB64}" x="748" y="24" width="104" height="104" preserveAspectRatio="xMidYMid slice"/>` : ""}
</svg>`;

  const statsSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 96" width="880" height="96">
  <rect x="1" y="1" width="878" height="94" rx="10" fill="#0d1117" stroke="#30363d" stroke-width="1.5"/>
  <g font-family="ui-monospace, monospace">
    <text x="36" y="46" font-size="28" font-weight="800" fill="#f0f6fc">${commitsCount}</text>
    <text x="36" y="70" font-size="12" letter-spacing="1.5" fill="#8b949e">${commitsLabel}</text>
    <text x="260" y="46" font-size="28" font-weight="800" fill="#f0f6fc">${prCount}</text>
    <text x="260" y="70" font-size="12" letter-spacing="1.5" fill="#8b949e">PULL REQS</text>
    <text x="470" y="46" font-size="28" font-weight="800" fill="#f0f6fc">${totalStars}</text>
    <text x="470" y="70" font-size="12" letter-spacing="1.5" fill="#8b949e">STARS</text>
    <text x="680" y="46" font-size="28" font-weight="800" fill="#3fb950">${bestStreak}D</text>
    <text x="680" y="70" font-size="12" letter-spacing="1.5" fill="#8b949e">BEST STREAK</text>
  </g>
</svg>`;

  const palettes = [
    ["#d29922", "#3a2d12"],
    ["#e38c2d", "#3a2412"],
    ["#3fb950", "#132e1c"],
    ["#d0564c", "#3a1614"],
  ];

  topProjects.forEach((p, i) => {
    const [l1, l2] = wrapText(p.description, 38);
    const [fg, bg] = palettes[i % palettes.length];
    const lang = p.primaryLanguage?.name || "Code";
    const lcol = p.primaryLanguage?.color || LANG_COLORS[lang] || "#8b949e";
    const dotX = Math.max(220, 404 - Math.round(lang.length * 7.2));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 432 132" width="432" height="132">
  <rect x="1" y="1" width="430" height="130" rx="10" fill="#0d1117" stroke="#30363d" stroke-width="1.5"/>
  ${makeIdenticon(p.name, fg, bg)}
  <text x="100" y="36" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif" font-size="16" font-weight="700" fill="#f0f6fc">${esc(p.name)}</text>
  <text x="100" y="58" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif" font-size="12.5" fill="#8b949e">${esc(l1)}</text>
  <text x="100" y="76" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif" font-size="12.5" fill="#8b949e">${esc(l2)}</text>
  <text x="100" y="110" font-family="ui-monospace, monospace" font-size="13" fill="#3fb950">★ ${p.stargazerCount}</text>
  <circle cx="${dotX}" cy="105" r="5" fill="${lcol}"/>
  <text x="414" y="110" text-anchor="end" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif" font-size="12.5" fill="#8b949e">${esc(lang)}</text>
</svg>`;
    fs.writeFileSync(path.join(ASSETS, `project-${i + 1}.svg`), svg);
  });

  /* Activity heatmap from last 26 weeks (or seeded fallback if no token locally) */
  const levelFill = {
    NONE: "#161b22",
    FIRST_QUARTILE: "#0e4429",
    SECOND_QUARTILE: "#006d32",
    THIRD_QUARTILE: "#26a641",
    FOURTH_QUARTILE: "#39d353",
  };
  const recentWeeks = calWeeks.slice(-26);
  const cells = [];
  if (recentWeeks.length) {
    recentWeeks.forEach((w, col) => {
      (w.contributionDays || []).forEach((d, row) => {
        const fill = levelFill[d.contributionLevel] || "#161b22";
        cells.push(`<rect x="${28 + col * 18}" y="${54 + row * 16}" width="12" height="12" rx="2" fill="${fill}"/>`);
      });
    });
  } else {
    let seed = 42;
    const lvls = ["#161b22", "#0e4429", "#006d32", "#26a641", "#39d353"];
    for (let col = 0; col < 26; col++) {
      for (let row = 0; row < 7; row++) {
        seed = (seed * 16807) % 2147483647;
        const n = seed % 9;
        const fill = lvls[n < 4 ? 0 : n < 6 ? 1 : n === 6 ? 2 : n === 7 ? 3 : 4];
        cells.push(`<rect x="${28 + col * 18}" y="${54 + row * 16}" width="12" height="12" rx="2" fill="${fill}"/>`);
      }
    }
  }

  const activitySvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 184" width="880" height="184">
  <rect x="1" y="1" width="878" height="182" rx="10" fill="#0d1117" stroke="#30363d" stroke-width="1.5"/>
  <text x="28" y="34" font-family="ui-monospace, monospace" font-size="13" font-weight="700" letter-spacing="1.5" fill="#3fb950">&gt; ACTIVITY</text>
  ${cells.join("")}
  <g font-family="ui-monospace, monospace">
    <text x="536" y="72" font-size="11" letter-spacing="1.2" fill="#8b949e">CURRENT STREAK</text>
    <text x="536" y="98" font-size="20" font-weight="800" fill="#f0f6fc">${curStreak} days</text>
    <text x="536" y="132" font-size="11" letter-spacing="1.2" fill="#8b949e">BEST STREAK</text>
    <text x="536" y="158" font-size="20" font-weight="800" fill="#3fb950">${bestStreak} days</text>
  </g>
</svg>`;

  fs.writeFileSync(path.join(ASSETS, "banner.svg"), bannerSvg);
  fs.writeFileSync(path.join(ASSETS, "about.svg"), aboutSvg);
  fs.writeFileSync(path.join(ASSETS, "stats.svg"), statsSvg);
  fs.writeFileSync(path.join(ASSETS, "activity.svg"), activitySvg);

  const rawSite = (data.websiteUrl || "").trim();
  const site = rawSite
    ? rawSite.startsWith("http")
      ? rawSite
      : `https://${rawSite}`
    : "https://portfolio-three-umber-arnvii9myq.vercel.app";

  const readme = `<p align="center">
  <img src="./assets/banner.svg" alt="${esc(data.name || USER)} — Pixel Workspace" width="100%" />
</p>

<p align="center">
  <sub>The window shows the weather in ${esc(data.location || "India")} right now. The monitor scrolls my latest repos; the shelf holds a book for each language I write.</sub>
</p>

<p align="center">
  <a href="https://github.com/${USER}">GitHub</a> · <a href="${site}">Website</a>
</p>

<p align="center">
  <img src="./assets/about.svg" alt="About ${esc(data.name || USER)}" width="100%" />
</p>

<p align="center">
  <img src="./assets/stats.svg" alt="GitHub Stats" width="100%" />
</p>

### \`> PROJECTS\`

<table>
  <tr>
    <td width="50%" align="center">
      <a href="${topProjects[0]?.url || `https://github.com/${USER}`}">
        <img src="./assets/project-1.svg" alt="${esc(topProjects[0]?.name || "Project 1")}" width="100%" />
      </a>
    </td>
    <td width="50%" align="center">
      <a href="${topProjects[1]?.url || `https://github.com/${USER}`}">
        <img src="./assets/project-2.svg" alt="${esc(topProjects[1]?.name || "Project 2")}" width="100%" />
      </a>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="${topProjects[2]?.url || `https://github.com/${USER}`}">
        <img src="./assets/project-3.svg" alt="${esc(topProjects[2]?.name || "Project 3")}" width="100%" />
      </a>
    </td>
    <td width="50%" align="center">
      <a href="${topProjects[3]?.url || `https://github.com/${USER}`}">
        <img src="./assets/project-4.svg" alt="${esc(topProjects[3]?.name || "Project 4")}" width="100%" />
      </a>
    </td>
  </tr>
</table>

<p align="center">
  <img src="./assets/activity.svg" alt="Activity" width="100%" />
</p>
`;

  fs.writeFileSync(path.join(ROOT, "README.md"), readme);
  console.log(`Updated README & SVGs for @${USER} (${topProjects.map((p) => p.name).join(", ")})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
