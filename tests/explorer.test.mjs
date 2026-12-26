import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { test } from "node:test"
import { recording } from "../tools/explorer.mjs"

test("public replay binds both receipts and verifies every published byte", () => {
  const sha256 = createHash("sha256").update("ok").digest("hex")
  const steps = Array.from({ length: 13 }, (_, i) => ({ stepId: "s"+i, path: "src/s"+i+".mjs", cache: "hit", sha256, stepKey: "key1_"+sha256 }))
  const run = { product: "tevm", mode: "replay", executionId: "a", hits: 13, misses: 0, testsOnly: false,
    journaledEvidenceCount: 13, steps, files: Object.fromEntries(steps.map(s => [s.path, sha256])), workDir: "/private" }
  const ci = { build: "a", passed: true, checks: { acceptance: true, compile: true, unit: 4 } }
  const make = (checks, text = "ok") => recording("default", run, checks, {}, () => text)
  assert.doesNotMatch(JSON.stringify(make(ci)), /private/)
  assert.throws(() => make({ ...ci, build: "b" }))
  assert.throws(() => make({ ...ci, passed: false }))
  assert.throws(() => make(ci, "different"), /Changed output/)
  run.steps.pop()
  assert.throws(() => make(ci))
})

test("both profiles replay into the public comparison", async () => {
  const { execFileSync } = await import("node:child_process")
  const { readFileSync } = await import("node:fs")
  const output = execFileSync(process.execPath, ["tools/explorer.mjs"], { encoding: "utf8" })
  const { variants } = JSON.parse(readFileSync(output.trim().split("\n").at(-1), "utf8"))
  assert.equal(variants.length, 2)
  const rows = variants[0].steps
  const alternate = new Map(variants[1].steps.map(s => [s.id, s]))
  for (const field of ["key", "sha256"]) {
    assert.deepEqual(rows.filter(s => s[field] !== alternate.get(s.id)[field]).map(s => s.id),
      ["integration-doc", "integration-test", "integration"])
  }
})
