import { existsSync } from "node:fs"
import { resolve } from "node:path"
const { createMemoryClient } = await import(
  resolve(existsSync("src/index.vibe") ? "src/index.js" : "src/index.mjs")
)
const db = createMemoryClient()
const call = (method, ...params) => db.request({ method, params })
const addr = "0x" + "a".repeat(40)
const snapshot = await call("evm_snapshot")
await call("anvil_setBalance", addr, "0x2a")
const balance = await call("eth_getBalance", addr)
await call("evm_revert", snapshot)
const result = { chainId: await call("eth_chainId"), balance, restored: await call("eth_getBalance", addr) }
if (process.argv.includes("--json")) console.log(JSON.stringify(result))
else console.log(result)
