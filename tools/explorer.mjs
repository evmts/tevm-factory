// Public replay format. Run only the two reviewed, bundled profiles. Never
// export raw reports (absolute paths, local provider details, author data).
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const read = path => JSON.parse(readFileSync(path, "utf8"))
const digest = text => createHash("sha256").update(text).digest("hex")
const profiles = ["default", "effect"]

export function recording(profile, run, ci, demo, source) {
  assert(profiles.includes(profile))
  assert.equal(run.product, "tevm")
  assert.equal(run.mode, "replay")
  assert.equal(run.testsOnly, false)
  assert.equal(ci.build, run.executionId)
  assert.equal(ci.passed, true)
  const { compile, acceptance, unit } = ci.checks
  assert(compile === true && acceptance === true && Number.isSafeInteger(unit) && unit > 0)
  assert.equal(run.steps.length, 13)
  assert.equal(run.hits, run.steps.length)
  assert.equal(run.misses, 0)
  assert.equal(run.journaledEvidenceCount, run.hits)
  assert.equal(new Set(run.steps.map(s => s.stepId)).size, run.hits)
  assert.equal(new Set(run.steps.map(s => s.path)).size, run.hits)
  const steps = run.steps.map(({ stepId: id, stepKey: key, path, sha256, cache }) => {
    assert.equal(cache, "hit")
    assert.match(key, /^key1_[a-f0-9]{64}$/)
    assert.match(path, /^(settings\.json|(src|tests|docs)\/[a-z][a-z0-9.-]+)$/)
    const text = source(path)
    assert.equal(digest(text), sha256, "Changed output " + path)
    assert.equal(run.files[path], sha256)
    return { id, path, key, sha256, text }
  })
  return { profile, checks: { compile, acceptance, unit }, demo, steps }
}

if (import.meta.main) {
  mkdirSync(".vibe", { recursive: true })
  const root = mkdtempSync(".vibe/explorer-")
  const variants = profiles.map(profile => {
    const out = join(root, profile)
    execFileSync(process.execPath, ["factory.mjs", "ci", "--product", "products/" + profile + ".json", "--out", out],
      { stdio: "inherit" })
    const workspace = join(out, "workspace")
    const demo = JSON.parse(execFileSync(process.execPath, ["../../../../checks/demo.mjs", "--json"],
      { cwd: workspace, env: { PATH: process.env.PATH, HOME: process.cwd() + "/" + workspace }, timeout: 30000 }))
    return recording(profile, read(join(out, "run-report.json")), read(join(out, "ci-report.json")), demo,
      file => readFileSync(join(workspace, file), "utf8"))
  })
  const file = join(root, "explorer.json")
  writeFileSync(file, JSON.stringify({ schema: "smithers/explorer/1", product: "tevm", variants }, null, 2) + "\n", { flag: "wx" })
  console.log(file)
}
