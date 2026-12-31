// Testabdeckung messen: Unit-Tests (Node) und Browser-Tests (Chromium), ein gemeinsamer Bericht in coverage/
import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { CoverageReport } from "monocart-coverage-reports";
import options from "./coverage.config.mjs";

const raw = "coverage/.unit-v8";
rmSync("coverage", { recursive: true, force: true });
const run = (cmd, args, env) => { const r = spawnSync(cmd, args, { stdio: "inherit", env: { ...process.env, ...env } }); if (r.status) process.exit(r.status); };
run("node", ["--test", "tests/unit/"], { NODE_V8_COVERAGE: raw });
run("npx", ["playwright", "test"], { COVERAGE: "1" }); // Browser-Tests legen ihre Daten über die Fixture in coverage/.cache ab

const mcr = new CoverageReport(options);
await mcr.addFromDir(raw);
const r = await mcr.generate();
console.log(`\nBericht: coverage/index.html · Zeilen ${r.summary.lines.pct} % · Funktionen ${r.summary.functions.pct} % · Zweige ${r.summary.branches.pct} %`);
