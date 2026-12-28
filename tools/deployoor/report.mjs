import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { verify } from "./evidence.mjs"
import { join } from "node:path"
import assert from "node:assert/strict"

const escape = text => String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
const seconds = ms => Number.isFinite(ms) ? (ms / 1000).toFixed(2) + " s" : "—"
const names = {
  incident: "August 18 resolution",
  floating: "Fresh resolution",
  pinned: "Controlled Tevm",
  edr: "EDR replacement",
  regression: "One VM change",
}
export function render(out, previous, report) {
  const { context } = previous
  const rows = [...previous.results, ...report.next.results]
  const chapters = context.managers.map(manager => {
    const items = rows.filter(row => row.manager === manager)
    const pinned = items.find(row => row.profile === "pinned")
    const checks = report.advice.checks.filter(check => check.name.startsWith(manager + "-"))
    return `<article id="${manager}">
<h2>${manager} <small>${escape(pinned.managerVersion)} · Node ${escape(pinned.node)}</small></h2>
<p>Open any row to see the first diagnostic or the transaction evidence. Times come from each consumer process. A dash indicates no observation.</p>
<div class="head"><span>Trial</span><span>Last stage</span><span>Install</span><span>Fixture</span></div>
${items.map(row => {
    const state = row.stage === "passed"
    const message = verify(row, row, context.fixture)
    const observed = {
      entry: row.entry, cutoff: row.cutoff, failure: row.failure, proof: row.proof,
      installMs: row.installMs, importMs: row.importMs, runMs: row.runMs,
      lockSha256: row.lockSha256, manifest: row.manifest, resolved: row.resolved,
    }
    return `<details ${row.profile === "incident" ? "open" : ""}>
<summary><b>${names[row.profile]}</b><span class="${state ? "pass" : "stop"}">${escape(row.stage)}</span><span>${seconds(row.installMs)}</span><span>${seconds(row.runMs)}</span></summary>
<section><strong>${escape(message)}</strong>
<p>${escape(row.failure ?? "1 ETH transferred · contract returned 42 · reversal confirmed · final balance 1 ETH")}</p>
<details><summary>Inspect manifest, versions and proof</summary><pre>${escape(JSON.stringify(observed, null, 2))}</pre></details></section></details>`
  }).join("")}
<h3>What changed since the baseline?</h3>
${checks.map(check => `<p><b>${escape(check.name)}</b> · ${escape(check.status)}<br>${escape(check.reason)}</p>`).join("")}
<p><a download href="${manager}.eval.json">Open ${manager} comparison in Flows ↓</a> &nbsp; Advanced play options → Run history → Evals → Open comparison.</p></article>`
  }).join("")
  const outcomes = context.managers.map(manager => {
    const time = profile => seconds(rows.find(row => row.manager === manager && row.profile === profile).runMs)
    return `<li><b>${manager}</b> · Tevm ${time("pinned")} · EDR ${time("edr")}</li>`
  }).join("")
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Deployoor · Tevm Factory</title>
<style>
*{box-sizing:border-box}body{background:#f6f5f0;color:#162b2b;margin:0;font:16px/1.55 system-ui,sans-serif}main,header>div{margin:auto;max-width:900px;padding:30px 20px}
header{background:#102f30;color:#fff;border-top:6px solid #f6be6c}header p{color:#d1e5dd;max-width:64ch}h1{font:500 clamp(32px,5vw,53px)/1.09 Georgia,serif;margin:28px 0 12px}
header strong,.head{font:700 12px/1.4 ui-monospace,monospace;letter-spacing:1px;text-transform:uppercase}header strong{color:#f6be6c}
a{color:#026154;text-underline-offset:3px}nav{display:flex;gap:14px;flex-wrap:wrap}nav a{display:inline-block;background:white;border:1px solid #abc6ba;padding:6px 17px;border-radius:24px}
article{padding:clamp(12px,3vw,28px);border:1px solid #ced7d0;border-radius:12px;background:white;margin:22px 0}
small{font:400 14px system-ui;color:#58716d}h2{margin:0 0 8px}h3{margin:24px 0 8px}p{overflow-wrap:anywhere}
.head,article>details>summary{display:grid;align-items:center;grid-template-columns:2fr 1fr .8fr .8fr;gap:8px;padding:13px 6px;font-variant-numeric:tabular-nums}
.head{color:#55706c}summary{cursor:pointer}article>details{border-top:1px solid #dde4de}summary:hover,summary:focus-visible{background:#f0f6f2}
summary b:before{content:"+ ";color:#647770}details[open]>summary b:before{content:"− "}.pass{color:#016647}.stop{color:#973c1b}
section{background:#f3f6f4;padding:15px;border-radius:6px;font-size:14px}pre,code{white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px}pre{max-height:380px;overflow:auto}
@media(max-width:550px){article>details>summary,.head{grid-template-columns:1.42fr 1.1fr .83fr .83fr;font-size:12px;gap:5px;padding:12px 0}.head{letter-spacing:0;font-size:11px}body{font-size:14px}}
</style>
<header><div><strong>Tevm Factory &nbsp; / &nbsp; ${context.mode === "smithers" ? "Smithers Flow" : "Direct baseline"}</strong>
<h1>One dependency changed.<br>The transaction failed.</h1>
<p>${context.source === "live" ? "Live package trials" : "Replay of recorded package trials. This view does not certify the live registry."} · ${rows.length} checks across ${context.managers.length} package manager${context.managers.length === 1 ? "" : "s"}.</p></div></header>
<main><nav>${context.managers.map(manager => `<a href="#${manager}">${manager}</a>`).join("")}<a href="#evidence">Evidence</a></nav>
<h3>Why Deployoor switched</h3>
<p><a href="https://github.com/raycashxyz/deployoor/pull/47">Deployoor #47</a> reported an unpublished platform package and incompatible Tevm exports. August resolution uses npm’s publication cutoff. pnpm and Yarn approximate that date with age limits. A present-day install can fail differently.</p>
<h3>Why a root pin wasn’t enough</h3>
<p>The published package could select sibling prereleases from a different release line. In the August npm reconstruction, CommonJS loaded and the ESM import failed. Pinning the sibling graph restored this fixture. An application can apply these overrides. A library cannot impose them on consumers.</p>
<h3>What the next release has to preserve</h3>
<p>Use the actual downstream client. Transfer 1 ETH, read 42, mine a reverting transaction and verify the state. Keep its fixture fixed. Advance only <code>@tevm/vm</code> from <code>next.148</code> to <code>rc.151</code>. A failure blocks the changed graph.</p>
<h3>Time inside the downstream transaction fixture</h3>
<ul>${outcomes}</ul>
<p>One run per environment, excluding install and the initial import checks. These measurements include the client startup and contract calls. They are not engine throughput estimates.</p>
${chapters}
<h2 id="evidence">Evidence and limits</h2>
<p>The two revisions are local snapshots of trial manifests. ${escape(report.advice.notice)} Root overrides demonstrate a controlled repair. A supported release still requires a clean ordinary install. The EDR comparison uses the successor package and the same contract fixture.</p>
<p>Each Flows file contains a failed comparison of the controlled and altered graphs, with hashes only. Import it for inspection. Keep the underlying test reports when sharing with an authorized reviewer.</p>
<p>Fixture <code>${context.fixture}</code><br>Handoff <code>${report.checkpoint}</code></p>
<p><a href="checkpoint.json">First phase</a> · <a href="result.json">Decision and second phase</a></p></main></html>\n`
  const path = join(out, "index.html")
  if (existsSync(path)) assert.equal(readFileSync(path, "utf8"), html, "Existing viewer differs")
  else writeFileSync(path, html, { mode: 0o600, flag: "wx" })
}
