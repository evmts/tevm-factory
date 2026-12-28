import assert from "node:assert/strict"

// This obligation lives outside generated code. A clean unit suite is not enough.
export async function checkRollback(createMemoryClient) {
  const address = "0x" + "17".repeat(20)
  const client = () => {
    const db = createMemoryClient()
    return (method, ...params) => db.request({ method, params })
  }
  const a = client(), b = client()
  const write = async (call, amount) => {
    await call("anvil_setBalance", address, amount)
    await call("evm_mine")
  }
  const expect = async (call, balance, height) => {
    assert.equal(await call("eth_getBalance", address, "latest"), balance)
    assert.equal(await call("eth_blockNumber"), height)
  }
  const initial = await a("evm_snapshot")
  await write(a, "0x2a")
  const branch = await a("evm_snapshot")
  await write(a, "0xff")
  const discarded = await a("evm_snapshot")
  await expect(b, "0x0", "0x0")
  const independent = await b("evm_snapshot")
  await write(b, "0x7")
  await expect(a, "0xff", "0x2")
  assert.equal(await a("evm_revert", branch), true)
  await expect(a, "0x2a", "0x1")
  assert.equal(await a("evm_revert", discarded), false, "Discarded branch was revived")
  assert.equal(await a("evm_revert", branch), false, "Snapshot was reusable")
  await expect(a, "0x2a", "0x1")
  await write(a, "0x100")
  await expect(a, "0x100", "0x2")
  assert.equal(await a("evm_revert", initial), true, "An earlier checkpoint was lost")
  await expect(a, "0x0", "0x0")
  await expect(b, "0x7", "0x1")
  assert.equal(await b("evm_revert", independent), true)
  await expect(b, "0x0", "0x0")
}
