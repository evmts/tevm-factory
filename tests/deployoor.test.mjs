import assert from "node:assert/strict"
import { test } from "node:test"
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { execute } from "../tools/deployoor/engine.mjs"
import {
  sha, digest, first, managers, stepsFor, key, identity, verify, validateBatch,
  checkpoint, publish, replay, reconcile,
} from "../tools/deployoor/evidence.mjs"

const fixture = sha("test fixture")
const ctx = identity({ selected: managers, fixture, runner: sha("runner"), mode: "smithers", source: "test" })
const temp = t => {
  const dir = mkdtempSync(join(tmpdir(), "consumer-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}
const proof = {
  status: "success", txHash: "0x" + "0".repeat(64), answer: "42", reverted: true,
  balance: "1000000000000000000", balanceAfterRevert: "1000000000000000000",
}
function sample({ profile, manager = "npm" }) {
  const row = {
    profile, manager, fixtureSha256: fixture, node: "v24.22.3", installMs: 100, managerVersion: "11.19.1",
    operation: digest({ context: ctx, parent: "test", step: { manager, profile } }),
    manifest: { profile }, stage: "passed", lockSha256: sha(profile),
    resolved: { "@deployoor/testing": ["0.3.1"], deployoor: ["0.7.1"], tevm: ["1.0.0-next.149"],
      "@tevm/block": ["1.0.0-next.148"], "@tevm/blockchain": ["1.0.0-next.148"],
      "@tevm/receipt-manager": ["1.0.0-next.148"], "@tevm/actions": ["1.0.0-next.149"],
      "@ethereumjs/evm": ["10.1.3"], "@tevm/vm": ["1.0.0-next.148"], viem: ["2.46.0"] },
  }
  switch (profile) {
    case "incident":
      row.cutoff = "2026-08-18T11:44:21Z"
      if (manager !== "npm") return { ...row, stage: "install", failure: "YN0016: @evmts/zevm-freebsd-arm64 quarantined" }
      return { ...row, stage: "import", entry: "import", failure: "SyntaxError: The requested module '@tevm/errors' does not provide an export named 'NoSignerAvailableError'" }
    case "floating":
      return { ...row, stage: "import", failure: "SyntaxError: The requested module '@ethereumjs/evm' does not provide an export named 'EOFContainer'" }
    case "regression":
      row.resolved["@tevm/vm"] = ["1.0.0-rc.151"]
      return { ...row, stage: "transaction", failure: "InternalRpcError: Details: invalid block stateRoot" }
    case "edr":
      row.resolved = { "@deployoor/testing": ["0.4.0"], deployoor: ["0.7.1"], "@nomicfoundation/edr": ["0.15.0"] }
      return { ...row, proof }
    case "pinned": return { ...row, proof }
  }
}
const baseline = () => ({ parent: "test", context: ctx, results: stepsFor(first, managers).map(sample) })

test("both runners preserve order and stop at the first unexpected failure", async () => {
  for (const mode of ["direct", "smithers"]) {
    const jobs = {}, ran = []
    for (const id of ["incident", "pinned", "edr"]) jobs[id] = async () => {
      ran.push(id)
      if (id === "pinned") throw Error("gate stopped")
    }
    await assert.rejects(execute(jobs, mode), /gate stopped/)
    assert.deepEqual(ran, ["incident", "pinned"])
    const id = await execute({ demo: async () => {} }, mode)
    assert.equal(Boolean(id), mode === "smithers")
  }
})

test("the handoff requires the exact fixture, every manager and every earlier obligation", () => {
  validateBatch(baseline(), first, ctx)
  for (const mutate of [
    rows => rows.pop(),
    rows => { rows[1] = rows[0] },
    rows => { rows[0].entry = "require" },
    rows => { rows[0].fixtureSha256 = sha("other") },
    rows => { rows[3].failure = "Network timeout. export { EOFContainer }" },
    rows => { rows[4].failure = rows[4].failure.replace("@ethereumjs/evm", "unrelated") },
    rows => { rows[5].stage = "passed" },
    rows => { rows[6].resolved["@tevm/block"] = ["0.0.0"] },
    rows => { rows[6].proof = { ...proof, reverted: false } },
    rows => { rows[7].proof = { ...proof, balanceAfterRevert: "0" } },
    rows => { delete rows[8].proof },
    rows => { rows[9].operation = sha("other") },
    rows => { rows[10].resolved["@nomicfoundation/edr"] = ["9.9.9"] },
  ]) {
    const batch = baseline()
    mutate(batch.results)
    assert.throws(() => validateBatch(batch, first, ctx))
  }
})

test("a completed destination recovers without a second write and refuses a conflicting retry", t => {
  const dir = temp(t)
  const file = join(dir, "checkpoint.json")
  const original = baseline()
  const expected = publish(file, original)
  assert.equal(publish(file, original), expected)
  assert.deepEqual(checkpoint(file, expected, ctx), original)
  assert.throws(() => publish(file, {}), /conflicts/)
  assert.throws(() => checkpoint(file, expected, { ...ctx, source: "live" }))
  assert.throws(() => checkpoint(file, undefined, ctx))
  writeFileSync(file, "{}")
  assert.throws(() => checkpoint(file, expected, ctx), /differs/)
  const row = sample({ profile: "regression" })
  const step = { manager: "npm", profile: "regression" }
  assert.equal(reconcile(dir, ctx, step, row.operation), undefined)
  const dest = join(dir, key(row) + ".json")
  publish(dest, row)
  const previous = readFileSync(dest)
  assert.deepEqual(reconcile(dir, ctx, step, row.operation), row)
  assert.throws(() => reconcile(dir, ctx, step, "changed"), /another execution/)
  assert.deepEqual(readFileSync(dest), previous)
})

test("a different VM is required and the Flows comparison carries digests only", () => {
  const control = sample({ profile: "pinned" }), broken = sample({ profile: "regression" })
  const view = replay([control, broken], "npm")
  assert.equal(view.candidate.steps[0].outcome, "failed")
  assert.equal(view.baseline.input, view.candidate.input)
  assert.notEqual(view.baseline.revision, view.candidate.revision)
  assert.doesNotMatch(JSON.stringify(view), /txHash|stateRoot|receipt|node_modules|next\.148/)
  assert.throws(() => verify({ ...broken, failure: "RPC timeout" }, broken, fixture))
  assert.throws(() => verify({ ...broken, resolved: control.resolved }, broken, fixture))
  assert.throws(() => replay([control, { ...broken, manifest: control.manifest }], "npm"))
})

test("the December recording matches all 15 expected observations", () => {
  const bytes = readFileSync("lessons/deployoor-2026-12-28.jsonl")
  assert.equal(sha(bytes), "8cbdfe562a00991acd86be53cab978f924712f4b1b093fe918f43fda6608e8bb")
  const rows = bytes.toString().trim().split("\n").map(line => JSON.parse(line))
  const steps = stepsFor([...first, "regression"], managers)
  assert.deepEqual(rows.map(key).sort(), steps.map(key).sort())
  for (const step of steps) verify(rows.find(row => key(row) === key(step)), step,
    "08e75bf38ef592ff8fe991e709d613124d251698040f360e213c60456ed121bf")
})
