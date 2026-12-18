#!/usr/bin/env node
import { runGeoAudit } from "../src/audit.js";

const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith("-"));
const jsonMode = args.includes("--json");
const minIdx = args.indexOf("--min");
const minScore = minIdx !== -1 && args[minIdx + 1] ? Number(args[minIdx + 1]) : null;

if (!target || args.includes("--help") || args.includes("-h")) {
  console.log(`
llms-txt-geo-check — Audit /llms.txt & GEO Readiness (0-100)

Usage:
  npx llms-txt-geo-check <url> [--json] [--min <score>]

Examples:
  npx llms-txt-geo-check https://pixoo.dev
  npx llms-txt-geo-check https://example.com --min 70
  npx llms-txt-geo-check https://example.com --json

Interactive web audit & copy-paste generator:
  https://pixoo.dev/tools/llms-txt-checker
  https://pixoo.dev/fr/outils/verificateur-llms-txt
`);
  process.exit(target ? 0 : 1);
}

try {
  const result = await runGeoAudit(target);

  if (jsonMode) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`\nGEO & llms.txt Audit — ${result.origin}`);
    console.log(`Score: ${result.score}/${result.maxScore}\n`);
    for (const check of result.checks) {
      const badge = check.passed ? "[PASS]" : "[FAIL]";
      const pts = `${String(check.points).padStart(2, " ")}/${String(check.maxPoints).padStart(2, " ")}`;
      console.log(`${badge} ${pts}  ${check.label} — ${check.detail}`);
    }
    console.log(
      `\nGenerate copy-paste /llms.txt & Next.js fixes: https://pixoo.dev/tools/llms-txt-checker`
    );
    console.log(
      `Estimate SMB AI automation ROI: https://pixoo.dev/tools/ai-automation-roi-calculator\n`
    );
  }

  if (minScore !== null && !Number.isNaN(minScore) && result.score < minScore) {
    process.exit(2);
  }
} catch (err) {
  console.error(`Audit failed: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
