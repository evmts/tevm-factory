import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { checkRollback } from "../checks/rollback.mjs"
import lesson from "../lessons/rollback.json" with { type: "json" }

// Change only the invalidation rule in the actual reviewed implementation.
// Require the independent gate to detect both mistakes with the old API intact.
const seed = JSON.parse(readFileSync("records/manifest.json", "utf8"))
const entry = Object.values(seed.entries).find(e => e.stepId === "state" && e.outputs[0].path.endsWith("state.mjs"))
const read = e => readFileSync("records/blobs/" + e.outputs[0].sha256, "utf8")
const source = read(entry)
const load = async text => (await import("data:text/javascript," + encodeURIComponent(text))).state
const create = state => () => {
  const db = state()
  const hex = x => "0x" + x.toString(16)
  return { request({ method, params }) {
    switch (method) {
      case "eth_blockNumber": return hex(db.height())
      case "eth_getBalance": return hex(db.get(params[0]))
      case "anvil_setBalance": return db.set(params[0], BigInt(params[1]))
      case "evm_mine": return db.mine()
      case "evm_snapshot": return hex(db.snapshot())
      case "evm_revert": return db.revert(BigInt(params[0]))
      default: throw Error(method)
    }
  } }
}

test("the saved obligation agrees with the reviewed state contract", async () => {
  assert.equal(lesson.gate, "checks/rollback.mjs")
  assert.match(readFileSync(lesson.source, "utf8"), /drops that snapshot and later ones/)
  await checkRollback(create(await load(source)))
})
for (const [rule, failure] of [["key===id", /Discarded branch/], ["true", /earlier checkpoint/]]) {
  test("rollback checker rejects " + rule, async () => {
    const variant = source.replace(/key *>= *id/, rule)
    assert.notEqual(variant, source)
    await assert.rejects(checkRollback(create(await load(variant))), failure)
  })
}
test("a shared client store and a disabled implementation both fail", async () => {
  const shared = create(await load(source))()
  await assert.rejects(checkRollback(() => shared), assert.AssertionError)
  await assert.rejects(checkRollback(() => ({ request: () => "0x0" })), assert.AssertionError)
})
