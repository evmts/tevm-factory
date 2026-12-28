import assert from "node:assert/strict"
import { createHash, randomUUID } from "node:crypto"
import { existsSync, linkSync, readFileSync, unlinkSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import lesson from "../../lessons/deployoor.json" with { type: "json" }

export const sha = bytes => createHash("sha256").update(bytes).digest("hex")
export const digest = value => sha(JSON.stringify(value))
export const managers = ["npm", "pnpm", "yarn"]
export const first = ["incident", "floating", "pinned", "edr"]
export const stepsFor = (profiles, selected) => profiles.flatMap(profile =>
  selected.map(manager => ({ manager, profile })))
export const second = ["regression"]
export const key = ({ manager, profile }) => manager + "-" + profile
export const format = "tevm-factory/deployoor/v1"
const hash = /^[0-9a-f]{64}$/
export function signature(row) {
  const detail = row.failure ?? ""
  if (row.stage === "install" && /@evmts\/zevm-[\w-]+/.test(detail) && /not found|404|YN0035|YN0016|ERR_PNPM_NO_(MATURE_)?MATCHING_VERSION|quarantined|published after/i.test(detail))
    return "ZEVM platform dependency unavailable at the cutoff"
  const missing = /^SyntaxError: The requested module '([^']+)' does not provide an export named '([^']+)'$/.exec(detail)
  if (row.stage === "import" && missing && [
    ["@tevm/errors", "NoSignerAvailableError"],
    ["@ethereumjs/evm", "EOFContainer"],
    ["viem/chains", "ekta"],
  ].some(([pkg, name]) => missing[1] === pkg && missing[2] === name))
    return "Incompatible exports in the installed graph"
  if (row.stage === "transaction" && /invalid block state\s*root/i.test(detail))
    return "State root mismatch after changing the VM"
  if (row.stage === "transaction" && /UnknownBlock|BlockNotFound/i.test(detail))
    return "Downstream receipt lookup failed"
  throw Error(key(row) + " encountered a new failure. Inspect the first diagnostic before changing the lesson.")
}

export function verify(row, expected, fixture) {
  assert.equal(row.manager, expected.manager)
  assert.equal(row.profile, expected.profile)
  assert.equal(row.fixtureSha256, fixture, "The downstream fixture changed")
  assert(hash.test(fixture))
  assert(managers.includes(row.manager))
  assert.match(row.node, /^v[0-9]+\./)
  assert.match(row.managerVersion, /^[0-9]+\./)
  assert(Number.isSafeInteger(row.installMs) && row.installMs >= 0)
  const positive = ["pinned", "edr"].includes(row.profile)
  assert([...first, ...second].includes(row.profile))
  if (row.stage !== "install") {
    assert(hash.test(row.lockSha256), "Missing lock digest")
    assert.deepEqual(row.resolved["@deployoor/testing"], [row.profile === "edr" ? "0.4.0" : "0.3.1"])
    assert.deepEqual(row.resolved.deployoor, ["0.7.1"])
    assert.deepEqual(row.profile === "edr" ? row.resolved["@nomicfoundation/edr"] : row.resolved.tevm,
      [row.profile === "edr" ? "0.15.0" : "1.0.0-next.149"])
  }
  if (row.profile === "incident") {
    assert.equal(row.cutoff, "2026-08-18T11:44:21Z")
    if (row.manager === "npm") {
      assert.equal(row.stage, "import")
      assert.equal(row.entry, "import")
      assert.match(row.failure, /NoSignerAvailableError/, "The historical import failure was not reproduced")
    } else {
      assert.equal(row.stage, "install")
      assert.match(row.failure, /@evmts\/zevm-[a-z0-9-]+/i)
    }
  }
  if (row.profile === "regression" || row.profile === "pinned") {
    assert.deepEqual(row.resolved["@tevm/vm"], [row.profile === "pinned" ? "1.0.0-next.148" : "1.0.0-rc.151"])
    assert.deepEqual(row.resolved.viem, ["2.46.0"])
    for (const pkg of ["@tevm/block", "@tevm/blockchain", "@tevm/receipt-manager"])
      assert.deepEqual(row.resolved[pkg], ["1.0.0-next.148"])
    assert.deepEqual(row.resolved["@tevm/actions"], ["1.0.0-next.149"])
    assert.deepEqual(row.resolved["@ethereumjs/evm"], ["10.1.3"])
  }
  if (row.profile === "regression") {
    assert.equal(row.stage, "transaction")
    assert.match(row.failure, /^InternalRpcError: .*Details: invalid block state\s*root/i)
  }
  if (!positive) {
    assert.notEqual(row.stage, "passed", "Control now passes. Reassess the registry or choose a different regression.")
    assert.equal(row.proof, undefined)
    return signature(row)
  }
  assert.equal(row.stage, "passed", key(row) + " failed at " + row.stage)
  assert.equal(row.failure, undefined)
  assert.match(row.proof?.txHash ?? "", /^0x[0-9a-f]{64}$/i)
  assert.deepEqual(row.proof, {
    txHash: row.proof.txHash, status: "success", balance: "1000000000000000000",
    answer: "42", reverted: true, balanceAfterRevert: "1000000000000000000",
  })
  return "Transfer, read, mined revert and final state verified"
}

export function validateBatch(batch, profiles, context) {
  assert.deepEqual(batch.context, context)
  assert.deepEqual(batch.results.map(key), stepsFor(profiles, context.managers).map(key))
  assert(batch.parent)
  for (const row of batch.results) {
    const step = { manager: row.manager, profile: row.profile }
    assert.equal(row.operation, digest({ context, parent: batch.parent, step }))
    verify(row, step, context.fixture)
  }
}

export function identity({ selected, fixture, runner, mode, source }) {
  assert(selected.length && new Set(selected).size === selected.length && selected.every(x => managers.includes(x)))
  assert(["smithers", "direct"].includes(mode))
  return { format, managers: selected, fixture, runner, mode, source, lesson: digest(lesson) }
}

// A local destination is the record. No "done" flag can precede the actual write.
// link(2) publishes a complete file without overwriting an earlier operation.
export function publish(destination, value) {
  const body = JSON.stringify(value, null, 2) + "\n"
  const pending = destination + "." + randomUUID()
  writeFileSync(pending, body, { flag: "wx", mode: 0o600 })
  try {
    try { linkSync(pending, destination) }
    catch (error) { if (error.code !== "EEXIST") throw error }
    assert.equal(sha(readFileSync(destination)), sha(body), "Destination conflicts with this operation")
  } finally { unlinkSync(pending) }
  return sha(body)
}

export function checkpoint(file, expected, context) {
  const bytes = readFileSync(file)
  assert.match(expected ?? "", hash, "Provide the digest from the originating process")
  assert.equal(sha(bytes), expected, "Checkpoint differs from the originating process")
  const batch = JSON.parse(bytes)
  validateBatch(batch, first, context)
  return batch
}

export function replay(results, manager) {
  const row = profile => results.find(r => r.manager === manager && r.profile === profile)
  const base = row("pinned"), candidate = row("regression")
  verify(base, { manager, profile: "pinned" }, base.fixtureSha256)
  verify(candidate, { manager, profile: "regression" }, base.fixtureSha256)
  const record = (r, ok) => ({
    revision: digest(r.manifest).slice(0, 16), mode: "manual", status: ok ? "completed" : "failed",
    input: r.fixtureSha256, steps: [{
      id: sha(manager + "/consumer").slice(0, 16), index: 1, definition: digest(lesson).slice(0, 16),
      outcome: ok ? "executed" : "failed", output: ok ? digest(r.proof) : null,
    }],
  })
  assert.notEqual(digest(base.manifest), digest(candidate.manifest), "Expected a distinct dependency change")
  return { format: "smithers.eval-replay.v1", stepId: null, baseline: record(base, true), candidate: record(candidate, false) }
}

export function reconcile(dir, context, step, expected) {
  const file = join(dir, key(step) + ".json")
  if (!existsSync(file)) return
  const row = JSON.parse(readFileSync(file, "utf8"))
  assert.equal(row.operation, expected, "Result belongs to another execution")
  verify(row, step, context.fixture)
  return row
}
