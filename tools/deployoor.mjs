import { readFileSync, mkdirSync, existsSync } from "node:fs"
import { join, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { parseArgs } from "node:util"
import { spawnSync } from "node:child_process"
import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { execute } from "./deployoor/engine.mjs"
import { review } from "./deployoor/review.mjs"
import { render } from "./deployoor/report.mjs"
import {
  sha, digest, key, managers, first, second, stepsFor, identity, verify, validateBatch,
  publish, checkpoint, replay, reconcile,
} from "./deployoor/evidence.mjs"

const text = { type: "string" }
const { values: options, positionals: [command, ...extra] } = parseArgs({
  allowPositionals: true, options: {
    out: text, tevm: text, smithers: text, manager: text, expect: text, records: text,
    direct: { type: "boolean" },
  },
})
assert(!extra.length && ["start", "resume", "run"].includes(command) && options.out && options.tevm,
  "Use start | resume --expect DIGEST | run with --out DIR --tevm DIR [--smithers DIR] [--manager npm|pnpm|yarn] [--records FILE] [--direct]")
assert(command === "start" || options.smithers, "Supply --smithers with a trusted Smithers checkout")
assert(command === "resume" || !options.expect, "Only resume accepts a checkpoint digest")
const out = resolve(options.out)
const root = resolve(options.tevm, "scripts/factory")
const runner = join(root, "deployoor-consumer.mjs")
const { deployoorManifest } = await import(pathToFileURL(runner))
const records = options.records ? readFileSync(options.records, "utf8") : null
const mode = options.direct ? "direct" : "smithers"
const context = identity({
  selected: options.manager ? [options.manager] : managers,
  fixture: sha(readFileSync(join(root, "deployoor-fixture.cjs"))),
  runner: digest([runner, join(root, "consumer-versions.mjs")].map(file => sha(readFileSync(file)))),
  mode, source: records === null ? "live" : "recording/" + sha(records),
})
const samples = new Map()
if (records !== null) {
  for (const line of records.trim().split(/\r?\n/)) {
    const row = JSON.parse(line)
    assert(!samples.has(key(row)), "Duplicate recording " + key(row))
    samples.set(key(row), row)
  }
}
function trial(step) {
  if (records !== null) {
    assert(samples.has(key(step)), "Missing recording " + key(step))
    return samples.get(key(step))
  }
  const run = spawnSync(process.execPath, [runner, "--manager", step.manager, "--profile", step.profile], {
    encoding: "utf8", stdio: "pipe", timeout: 720000, maxBuffer: 2097152,
    env: { PATH: process.env.PATH, HOME: process.env.HOME },
  })
  if (run.error) throw run.error
  assert([0, 1].includes(run.status) && run.stdout.trim(), "Runner stopped without a report for " + key(step))
  const row = JSON.parse(run.stdout)
  assert.equal(run.status, row.stage === "passed" ? 0 : 1, "Runner exit disagrees with report")
  return row
}

async function batch(profiles, parent) {
  const results = [], jobs = {}, start = performance.now()
  for (const step of stepsFor(profiles, context.managers)) {
    const { manager, profile } = step
    const operation = digest({ context, parent, step })
    const manifest = deployoorManifest(profile, manager)
    jobs[key(step)] = async () => {
      const file = join(out, key(step) + ".json")
      let row = reconcile(out, context, step, operation)
      if (!row) {
        const begin = performance.now()
        const measured = trial(step)
        row = { ...measured, operation, manifest, elapsedMs: Math.round(performance.now() - begin) }
        try { verify(row, step, context.fixture) } catch (error) {
          const name = "inspect-" + key(step) + "-" + randomUUID() + ".json"
          publish(join(out, name), row)
          throw Error(error.message + ". Details in " + name)
        }
        publish(file, row)
      }
      assert.deepEqual(row.manifest, manifest)
      console.log(key(row), row.stage, verify(row, step, context.fixture))
      results.push(row)
    }
  }
  const executionId = await execute(jobs, mode)
  const report = { context, parent, results, executionId, elapsedMs: Math.round(performance.now() - start) }
  validateBatch(report, profiles, context)
  return report
}

console.log(records === null ? "Live consumer installs" : "Recorded evidence only. No new installs or execution measurements.", mode)
const handoff = join(out, "checkpoint.json")
let expected = options.expect
if (command !== "resume") {
  mkdirSync(out, { mode: 0o700 })
  const original = await batch(first, randomUUID())
  expected = publish(handoff, original)
  console.log("Handoff digest", expected)
}
if (command !== "start") {
  const initial = checkpoint(handoff, expected, context)
  // A copied checkpoint must never supply code or arbitrary paths. Read code only
  // from the explicitly selected, trusted repositories on this host.
  for (const row of initial.results) assert.deepEqual(row.manifest, deployoorManifest(row.profile, row.manager))
  const target = join(out, "result.json")
  const smithers = resolve(options.smithers)
  const reviewer = join(smithers, "packages/ci/examples/review-revisions.mjs")
  const { replayFailure } = await import(pathToFileURL(join(smithers, "apps/patterns-site/site/eval-replay.mjs")))
  const saved = existsSync(target) ? JSON.parse(readFileSync(target, "utf8")) : null
  const next = saved ? saved.next : await batch(second, expected)
  assert.equal(next.parent, expected)
  validateBatch(next, second, context)
  for (const row of next.results) {
    const step = { manager: row.manager, profile: row.profile }
    assert.equal(row.operation, digest({ context, parent: expected, step }))
    assert.deepEqual(row.manifest, deployoorManifest(row.profile, row.manager))
    assert.deepEqual(reconcile(out, context, step, row.operation), row, "Missing or conflicting destination evidence")
  }
  const rows = [...initial.results, ...next.results]
  const advice = review(rows, reviewer)
  for (const check of advice.checks) console.log(check.name, check.status, check.reason)
  const comparisons = {}
  for (const manager of context.managers) {
    const record = replay(rows, manager)
    const comparison = replayFailure(JSON.stringify(record))
    assert.equal(comparison.verdict, "fail")
    comparisons[manager] = publish(join(out, manager + ".eval.json"), record)
  }
  // Git stamps each throwaway commit. Compare the substantive decision on a retry.
  if (saved) {
    for (const part of ["checks", "changes", "uncovered", "notice"]) assert.deepEqual(advice[part], saved.advice[part])
    advice.approved = saved.advice.approved
    advice.head = saved.advice.head
  }
  const result = {
    checkpoint: expected, next, advice, comparisons,
    measuredWorkflowMs: initial.elapsedMs + next.elapsedMs,
    source: context.source, decision: "Block the changed Tevm graph. Keep required checks enabled.",
  }
  console.log("Result digest", publish(target, result))
  render(out, initial, result)
  console.log(result.decision)
}
