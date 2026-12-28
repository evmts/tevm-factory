import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { sha256 } from "../factory/cache.mjs"
import { verify } from "../factory/ci.mjs"
import { gates } from "../project.mjs"

const cli = (...args) => spawnSync(process.execPath, ["factory.mjs", ...args], { encoding: "utf8", timeout: 30_000 })
const json = (...path) => JSON.parse(readFileSync(join(...path), "utf8"))
function scratch(t) {
  mkdirSync(".vibe", { recursive: true })
  const dir = mkdtempSync(resolve(".vibe", "test-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}

// state-test fails while rpc-test is still running, until the marker file is removed.
const stub = `#!/usr/bin/env node
import { existsSync, writeFileSync } from "node:fs"
import { setTimeout } from "node:timers/promises"
let input = ""
for await (const chunk of process.stdin) input += chunk
const { id } = JSON.parse(input)
if (existsSync(new URL("fail", import.meta.url))) {
  const started = new URL("rpc-started", import.meta.url)
  if (id === "state-test") {
    for (let i = 0; i < 200 && !existsSync(started); i++) await setTimeout(25)
    process.exit(1)
  }
  if (id === "rpc-test") {
    writeFileSync(started, "")
    await setTimeout(250)
  }
}
console.log("// " + id)
`

test("a failed agent recording resumes from its completed steps", (t) => {
  const dir = scratch(t)
  const agent = join(dir, "agent.mjs")
  writeFileSync(agent, stub, { mode: 0o755 })
  writeFileSync(join(dir, "fail"), "")
  const author = ["--agent", agent, "--model", "stub", "--limit", "20"]

  const first = cli("record", "--cold", ...author, "--out", join(dir, "first"))
  assert.equal(first.status, 1, first.stdout + first.stderr)
  assert.equal(json(dir, "first", "run-report.json").failed, true)

  rmSync(join(dir, "fail"))
  const records = join(dir, "first", "records")
  assert.equal(json(records + ".identity.json").model, "stub")
  const second = cli("record", ...author, "--records", records, "--out", join(dir, "second"))
  assert.equal(second.status, 0, second.stdout + second.stderr)
  const cache = new Map(json(dir, "second", "run-report.json").steps.map((s) => [s.stepId, s.cache]))
  for (const id of ["contracts-test", "contracts", "rpc-test"]) assert.equal(cache.get(id), "hit", id)
  assert.equal(cache.get("state-test"), "miss")
})

test("a trailing slash on --records keeps the recorded author", (t) => {
  const records = join(scratch(t), "records")
  cpSync("records", records, { recursive: true })
  cpSync("records.sha256", records + ".sha256")
  const identity = { provider: "interactive", model: "custom-author", tools: [] }
  writeFileSync(records + ".identity.json", JSON.stringify(identity))
  const plain = cli("plan", "--records", records)
  const slash = cli("plan", "--records", records + "/")
  assert.equal(plain.status, 0, plain.stderr)
  assert.equal(slash.status, 0, slash.stderr)
  // The bundled answers belong to another model, so this identity must not reuse them.
  assert.match(plain.stdout, /^author +contracts-test /m)
  assert.equal(slash.stdout, plain.stdout)
})

test("a failed gate keeps the end of its output in the CI report", async (t) => {
  const dir = scratch(t)
  const workDir = join(dir, "workspace")
  mkdirSync(join(workDir, "src"), { recursive: true })
  mkdirSync(join(workDir, "tests"))
  const source = 'process.stderr.write("x".repeat(4000) + "GATE_SENTINEL")\nprocess.exit(1)\n'
  writeFileSync(join(workDir, "src/index.mjs"), source)
  writeFileSync(join(workDir, "tests/a.test.mjs"), 'import { test } from "node:test"\ntest("a", () => {})\n')
  const product = { files: { integration: "src/index.mjs" } }
  const report = { executionId: "fixture", workDir, files: { "src/index.mjs": sha256(source) } }
  await assert.rejects(verify(product, report), /GATE_SENTINEL/)
  const saved = json(dir, "ci-report.json")
  assert.equal(saved.passed, false)
  assert.match(saved.errors.acceptance, /GATE_SENTINEL/)
})

test("acceptance catches a client that passes its own tests but ignores balance writes", async (t) => {
  const dir = scratch(t)
  const workDir = join(dir, "workspace")
  mkdirSync(join(workDir, "src"), { recursive: true })
  mkdirSync(join(workDir, "tests"))
  const source = `export function createMemoryClient() {
    return { request: async () => "0x0" }
  }`
  const smoke = `import { test } from "node:test"
    import assert from "node:assert/strict"
    import { createMemoryClient } from "../src/index.mjs"
    test("initial block", async () => {
      assert.equal(await createMemoryClient().request({ method: "eth_blockNumber" }), "0x0")
    })`
  writeFileSync(join(workDir, "src/index.mjs"), source)
  writeFileSync(join(workDir, "tests/smoke.test.mjs"), smoke)
  const product = { files: { integration: "src/index.mjs" } }
  const files = { "src/index.mjs": sha256(source), "tests/smoke.test.mjs": sha256(smoke) }
  // Verification can stop as soon as acceptance fails. Check the smoke test independently.
  assert.equal(await gates(workDir, product).unit(), 1)
  await assert.rejects(verify(product, { executionId: "stale-balance", workDir, files }))
  const saved = json(dir, "ci-report.json")
  assert.equal(saved.passed, false)
  assert.equal(saved.checks.compile, true)
  assert.match(saved.errors.acceptance, /AssertionError/)
})

test("the unit gate rejects unfinished tests", async (t) => {
  const dir = scratch(t)
  mkdirSync(join(dir, "tests"))
  const file = join(dir, "tests/a.test.mjs")
  const passing = 'import { test } from "node:test"\ntest("a", () => {})\n'
  const { unit } = gates(dir, { files: {} })
  writeFileSync(file, passing)
  assert.equal(await unit(), 1)
  writeFileSync(file, passing + 'test("b", { todo: true }, () => { throw Error("unfinished") })\n')
  await assert.rejects(unit(), /Missing tests/)
})

test("start rejects the unsupported port option", (t) => {
  const result = cli("start", "--port", "8080", "--out", join(scratch(t), "run"))
  assert.equal(result.status, 1)
  assert.match(result.stderr, /Unknown option '--port'/)
})

test("CI prints the measured verification interval", (t) => {
  const out = join(scratch(t), "run")
  const result = cli("ci", "--out", out)
  assert.equal(result.status, 0, result.stderr)
  const printed = Number(result.stdout.match(/Verified .*? (\d+)ms\s*$/s)?.[1])
  const report = json(out, "ci-report.json")
  assert.equal(printed, Math.round(report.elapsedMs))
  assert.equal(report.totalMs, report.elapsedMs)
})

test("repeated choices preserve the first lane in the authored packet", (t) => {
  const packet = (...options) => {
    const dir = join(scratch(t), "packets")
    const result = cli("plan", "--cold", "--packets", dir, ...options)
    assert.equal(result.status, 0, result.stderr)
    return json(dir, "contracts-test.json")
  }
  const combined = packet("--choice", "contracts=repository,integration=repository")
  const repeated = packet("--choice", "contracts=repository", "--choice", "integration=repository")
  assert.notEqual(combined.stepKey, packet("--choice", "integration=repository").stepKey)
  assert.deepEqual(repeated, combined)
})
