import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { tmpdir } from "node:os"
import assert from "node:assert/strict"
import { key } from "./evidence.mjs"

// These are *local* revisions of the actual trial manifests. No remote, hook or PR is involved.
export function review(results, script) {
  const cwd = mkdtempSync(join(tmpdir(), "tevm-review-"))
  const run = (cmd, ...args) => execFileSync(cmd, args, {
    cwd, encoding: "utf8", env: { PATH: process.env.PATH, HOME: cwd, GIT_CONFIG_NOSYSTEM: "1" },
  }).trim()
  const git = (...args) => run("git", "-c", "core.hooksPath=/dev/null", "-c", "user.name=Factory",
    "-c", "user.email=factory@example.invalid", ...args)
  const commit = message => {
    git("add", "fixtures")
    git("commit", "-qm", message)
    return git("rev-parse", "HEAD")
  }
  const checks = []
  try {
    git("init", "-q")
    mkdirSync(join(cwd, "fixtures"))
    const save = (row, name) => {
      const file = "fixtures/" + name + ".json"
      writeFileSync(join(cwd, file), JSON.stringify(row.manifest, null, 2))
      return file
    }
    const fixture = "fixtures/consumer.sha256"
    writeFileSync(join(cwd, fixture), results[0].fixtureSha256)
    for (const row of results.filter(r => ["pinned", "edr"].includes(r.profile))) {
      assert.equal(row.stage, "passed")
      checks.push({ name: key(row), result: "passed", inputs: [fixture, save(row, key(row))] })
    }
    const approved = commit("Controlled resolution and EDR baseline")
    for (const row of results.filter(r => r.profile === "regression")) save(row, row.manager + "-pinned")
    const head = commit("Change only the Tevm dependency constraint")
    writeFileSync(join(cwd, "evidence.json"), JSON.stringify({ revision: approved, checks }))
    const advice = JSON.parse(run(process.execPath, script, "--approved", approved, "--head", head,
      "--evidence", "evidence.json", "--json"))
    assert.equal(advice.approved, approved)
    assert.equal(advice.head, head)
    assert.deepEqual(advice.checks.map(c => [c.name, c.status]), checks.map(c =>
      [c.name, c.name.endsWith("-pinned") ? "recheck" : "unchanged"]))
    return advice
  } finally { rmSync(cwd, { recursive: true, force: true }) }
}
