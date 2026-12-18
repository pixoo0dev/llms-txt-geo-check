# `llms-txt-geo-check`

Zero-dependency Node.js CLI to audit any website for **`/llms.txt`**, **`/llms-full.txt`**, **AI crawler rules** (`OAI-SearchBot`, `GPTBot`, `PerplexityBot`, `ClaudeBot`, `Bingbot`, `Googlebot`), **`/sitemap.xml`**, **HTTP `Link` / HTML discovery**, **Schema.org JSON-LD**, and **Canonical / OpenGraph / TTFB**.

Built and maintained by **[pixoo.dev](https://pixoo.dev)** — independent senior Next.js, React Native, E-Commerce & AI Automation studio.

## Quick Start

```bash
npx llms-txt-geo-check https://pixoo.dev
```

## CI / GitHub Actions Gate

Fail a build if your site's GEO score drops below 75:

```bash
npx llms-txt-geo-check https://yourdomain.com --min 75
```

JSON output:

```bash
npx llms-txt-geo-check https://yourdomain.com --json
```

## Programmatic API

```js
import { runGeoAudit } from "llms-txt-geo-check";

const report = await runGeoAudit("https://yourdomain.com");
console.log(report.score, report.checks);
```

## Free Interactive Web Tools

- **Web GEO & `llms.txt` Checker (0–100 + copy-paste fixes)**: [pixoo.dev/tools/llms-txt-checker](https://pixoo.dev/tools/llms-txt-checker) · [Version française](https://pixoo.dev/fr/outils/verificateur-llms-txt)
- **AI Automation ROI & Payback Calculator**: [pixoo.dev/tools/ai-automation-roi-calculator](https://pixoo.dev/tools/ai-automation-roi-calculator) · [Version française](https://pixoo.dev/fr/outils/calculateur-roi-automatisation-ia)
- **2026 Website, Mobile App, E-Commerce & SaaS Cost Calculator**: [pixoo.dev/tools/website-cost-calculator](https://pixoo.dev/tools/website-cost-calculator) · [Version française](https://pixoo.dev/fr/outils/calculateur-budget-site-web)
- **Next.js 16 `llms.txt` Starter (MIT)**: [github.com/pixoo0dev/nextjs-llms-txt-geo-starter](https://github.com/pixoo0dev/nextjs-llms-txt-geo-starter)

## Scoring Breakdown (100 Points)

| Signal | Max Points |
| --- | --- |
| `/llms.txt` Markdown manifest (H1 + links) | 25 |
| `/llms-full.txt` knowledge base depth | 15 |
| `robots.txt` AI crawler permissions (6 bots) | 20 |
| `/sitemap.xml` discovery & URL count | 15 |
| HTTP `Link` / HTML `alternate` discovery | 10 |
| Schema.org JSON-LD entity blocks | 10 |
| Canonical, `og:image` & TTFB < 1,200 ms | 5 |

## License

MIT © [Ahmed — pixoo.dev](https://pixoo.dev)
