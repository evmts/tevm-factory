import { existsSync } from "node:fs"
import { resolve } from "node:path"
const { createMemoryClient } = await import(
  resolve(existsSync("src/index.vibe") ? "src/index.js" : "src/index.mjs")
)
import { checkRollback } from "./rollback.mjs"
const db = createMemoryClient()
const call = (method, ...params) => db.request({ method, params })
import assert from "node:assert/strict"
for (let i = 0; i < 32; i++) {
  const a = "0x" + (i + 1).toString(16).padStart(40, "0"),
    n = "0x" + (2n ** BigInt(i * 8)).toString(16)
  const mark = await call("evm_snapshot")
  await call("anvil_setBalance", a, n)
  await call("evm_mine")
  assert.equal(await call("eth_getBalance", a, "latest"), n)
  assert(await call("evm_revert", mark))
  assert.equal(await call("eth_getBalance", a), "0x0")
  assert.equal(await call("eth_blockNumber"), "0x0")
  assert.equal(await call("evm_revert", mark), false)
}
await checkRollback(createMemoryClient)
console.log("verified")
