const AI_BOTS = [
  "OAI-SearchBot",
  "GPTBot",
  "PerplexityBot",
  "ClaudeBot",
  "Bingbot",
  "Googlebot",
];

function normalizeOrigin(input) {
  const raw = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  const url = new URL(raw);
  return url.origin;
}

async function safeFetch(url, timeoutMs = 10000) {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "llms-txt-geo-check/1.0 (+https://pixoo.dev/tools/llms-txt-checker)",
        Accept: "*/*",
      },
    });
    const text = await res.text();
    return {
      ok: res.ok,
      status: res.status,
      text,
      headers: res.headers,
      ttfbMs: Date.now() - started,
      error: null,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      text: "",
      headers: new Headers(),
      ttfbMs: Date.now() - started,
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    clearTimeout(timer);
  }
}

function parseBotAllowance(robotsText) {
  const blocks = [];
  let currentAgents = [];
  let currentRules = [];

  for (const rawLine of robotsText.split(/\r?\n/)) {
    const line = rawLine.split("#")[0].trim();
    if (!line) continue;
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const val = line.slice(idx + 1).trim();

    if (key === "user-agent") {
      if (currentRules.length > 0 && currentAgents.length > 0) {
        blocks.push({ agents: currentAgents, rules: currentRules });
        currentAgents = [];
        currentRules = [];
      }
      currentAgents.push(val.toLowerCase());
    } else if (key === "allow" || key === "disallow") {
      currentRules.push({ key, val });
    }
  }
  if (currentAgents.length > 0) {
    blocks.push({ agents: currentAgents, rules: currentRules });
  }

  const results = {};
  for (const bot of AI_BOTS) {
    const lower = bot.toLowerCase();
    const specific = blocks.find((b) => b.agents.includes(lower));
    const wildcard = blocks.find((b) => b.agents.includes("*"));
    const target = specific || wildcard;

    let allowed = true;
    if (target) {
      const blocksAll = target.rules.some((r) => r.key === "disallow" && r.val === "/");
      const allowsRoot = target.rules.some((r) => r.key === "allow" && r.val === "/");
      if (blocksAll && !allowsRoot) allowed = false;
    }
    results[bot] = {
      allowed,
      explicit: Boolean(specific),
    };
  }
  return results;
}

export async function runGeoAudit(inputUrl, { timeoutMs = 10000 } = {}) {
  const origin = normalizeOrigin(inputUrl);

  const [home, llms, llmsFull, robots, sitemap] = await Promise.all([
    safeFetch(`${origin}/`, timeoutMs),
    safeFetch(`${origin}/llms.txt`, timeoutMs),
    safeFetch(`${origin}/llms-full.txt`, timeoutMs),
    safeFetch(`${origin}/robots.txt`, timeoutMs),
    safeFetch(`${origin}/sitemap.xml`, timeoutMs),
  ]);

  const checks = [];
  let score = 0;

  // 1. /llms.txt (25 pts)
  const llmsHasH1 = /^#\s+\S+/m.test(llms.text);
  const llmsLinks = (llms.text.match(/\[[^\]]+\]\(https?:\/\/[^)]+\)/g) || []).length;
  const llmsPts = !llms.ok
    ? 0
    : (llmsHasH1 ? 15 : 8) + (llmsLinks >= 3 ? 10 : llmsLinks > 0 ? 5 : 0);
  score += llmsPts;
  checks.push({
    id: "llms-txt",
    label: "/llms.txt manifest",
    passed: llms.ok && llmsHasH1,
    points: llmsPts,
    maxPoints: 25,
    detail: llms.ok
      ? `HTTP ${llms.status} | H1=${llmsHasH1} | links=${llmsLinks} | ${llms.text.length} chars`
      : `HTTP ${llms.status || "ERR"}${llms.error ? ` (${llms.error})` : ""}`,
  });

  // 2. /llms-full.txt (15 pts)
  const llmsFullPts = !llmsFull.ok
    ? 0
    : llmsFull.text.length >= 2000
      ? 15
      : llmsFull.text.length >= 400
        ? 10
        : 5;
  score += llmsFullPts;
  checks.push({
    id: "llms-full-txt",
    label: "/llms-full.txt knowledge base",
    passed: llmsFull.ok && llmsFull.text.length >= 400,
    points: llmsFullPts,
    maxPoints: 15,
    detail: llmsFull.ok
      ? `HTTP ${llmsFull.status} | ${llmsFull.text.length} chars`
      : `HTTP ${llmsFull.status || "ERR"}`,
  });

  // 3. robots.txt AI bots (20 pts)
  const bots = robots.ok ? parseBotAllowance(robots.text) : {};
  const allowedCount = Object.values(bots).filter((b) => b.allowed).length;
  const robotsPts = robots.ok ? Math.round((allowedCount / AI_BOTS.length) * 20) : 0;
  score += robotsPts;
  checks.push({
    id: "robots-ai-bots",
    label: "robots.txt AI crawlers",
    passed: robots.ok && allowedCount === AI_BOTS.length,
    points: robotsPts,
    maxPoints: 20,
    detail: robots.ok
      ? `${allowedCount}/${AI_BOTS.length} bots allowed (${AI_BOTS.filter((b) => bots[b]?.allowed).join(", ") || "none"})`
      : `HTTP ${robots.status || "ERR"}`,
    bots,
  });

  // 4. sitemap.xml (15 pts)
  const sitemapUrls = (sitemap.text.match(/<loc>/g) || []).length;
  const sitemapPts = sitemap.ok ? (sitemapUrls >= 5 ? 15 : sitemapUrls > 0 ? 10 : 5) : 0;
  score += sitemapPts;
  checks.push({
    id: "sitemap-xml",
    label: "/sitemap.xml",
    passed: sitemap.ok && sitemapUrls > 0,
    points: sitemapPts,
    maxPoints: 15,
    detail: sitemap.ok ? `HTTP ${sitemap.status} | ${sitemapUrls} URLs` : `HTTP ${sitemap.status || "ERR"}`,
  });

  // 5. Discovery header / alternate link (10 pts)
  const linkHeader = home.headers.get("link") || "";
  const hasHeaderLink = /llms\.txt/i.test(linkHeader);
  const hasHtmlAlternate = /<link[^>]+llms\.txt/i.test(home.text);
  const discoveryPts = hasHeaderLink && hasHtmlAlternate ? 10 : hasHeaderLink || hasHtmlAlternate ? 7 : 0;
  score += discoveryPts;
  checks.push({
    id: "llms-discovery",
    label: "HTTP Link / HTML discovery",
    passed: discoveryPts > 0,
    points: discoveryPts,
    maxPoints: 10,
    detail: `HTTP Link=${hasHeaderLink} | HTML alternate=${hasHtmlAlternate}`,
  });

  // 6. Schema.org JSON-LD (10 pts)
  const jsonLdMatches = home.text.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>/gi) || [];
  const schemaPts = jsonLdMatches.length > 0 ? 10 : 0;
  score += schemaPts;
  checks.push({
    id: "schema-json-ld",
    label: "Schema.org JSON-LD",
    passed: schemaPts === 10,
    points: schemaPts,
    maxPoints: 10,
    detail: `${jsonLdMatches.length} JSON-LD block(s) found`,
  });

  // 7. Canonical + OpenGraph + TTFB (5 pts)
  const hasCanonical = /<link[^>]+rel=["']canonical["']/i.test(home.text);
  const hasOgImage = /<meta[^>]+property=["']og:image["']/i.test(home.text);
  const metaPts = (hasCanonical ? 2 : 0) + (hasOgImage ? 2 : 0) + (home.ok && home.ttfbMs < 1200 ? 1 : 0);
  score += metaPts;
  checks.push({
    id: "meta-ttfb",
    label: "Canonical, OG image & TTFB",
    passed: hasCanonical && hasOgImage,
    points: metaPts,
    maxPoints: 5,
    detail: `canonical=${hasCanonical} | og:image=${hasOgImage} | ttfb=${home.ttfbMs}ms`,
  });

  return {
    origin,
    checkedAt: new Date().toISOString(),
    score,
    maxScore: 100,
    checks,
  };
}
