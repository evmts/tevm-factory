import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { once } from 'node:events'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import test from 'node:test'
import { Effect } from 'effect'
import { WebSocket } from 'ws'

const who = '0x' + '01'.repeat(20)
const word = '0x' + 'ff'.repeat(32)
const packet = (method, params = [], id = 1) => ({ jsonrpc: '2.0', method, params, id })

async function architecture(t, profile) {
  mkdirSync('.vibe', { recursive: true })
  const dir = mkdtempSync(resolve('.vibe', 'architecture-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const out = join(dir, 'run')
  execFileSync(process.execPath, ['factory.mjs', 'ci', '--product', 'products/' + profile + '.json', '--out', out],
    { timeout: 120000 })
  const src = join(out, 'workspace/src')
  const load = file => import(pathToFileURL(join(src, file)))
  return { load, ...await load(profile === 'repository' ? 'index.mjs' : 'index.js') }
}

test('isolated storage, balances and code rewind atomically through both local clients', async t => {
  for (const name of ['repository', 'effect-repository']) {
    const { createMemoryClient } = await architecture(t, name)
    const a = createMemoryClient(), b = createMemoryClient()
    const request = (method, ...params) => a.request(packet(method, params))
    const before = await request('evm_snapshot')
    await request('anvil_setCode', who, '0xaabb')
    await request('anvil_setStorageAt', who, '0x1', word)
    await request('anvil_setBalance', who, '0xf')
    await request('evm_increaseTime', '0x2')
    const later = await request('evm_snapshot')
    assert.equal(await request('eth_getStorageAt', who, '0x1'), word)
    assert.equal(await request('eth_getCode', who), '0xaabb')
    assert.equal(await b.request(packet('eth_getCode', [who])), '0x')
    assert.equal(await request('evm_revert', before), true)
    assert.equal(await request('evm_revert', later), false)
    assert.equal(await request('eth_getStorageAt', who, '0x1'), '0x' + '00'.repeat(32))
    assert.equal(await request('eth_getCode', who), '0x')
    assert.equal(await request('eth_getBalance', who), '0x0')
    assert.equal(await request('evm_increaseTime', '0x1'), '0x1')
  }
})

test('one assembled client serves correlated HTTP and WebSocket requests, scoped subscriptions and cleanup', { timeout: 20000 }, async t => {
  const { assemble } = await architecture(t, 'repository')
  let url, subscriptions = 0, deliver
  const node = assemble({
    subscribe: (params, post) => {
      assert.deepEqual(params, ['newHeads'])
      subscriptions++
      deliver = post
      return () => { subscriptions-- }
    },
    http: { send: async ({ body, signal }) => (await fetch(url, { body, signal, method: 'POST' })).text() }
  })
  const handle = await node.server.listen({})
  t.after(() => node.server.close({ handle }))
  url = 'http://127.0.0.1:' + handle.port
  const call = packet('eth_chainId')
  const direct = await node.client.request(call)
  assert.equal((await node.http.post({ request: call })).result, direct)
  const mark = node.devtools.snapshot({})
  await node.client.request(packet('anvil_setBalance', [who, '0x2a']))
  const read = packet('eth_getBalance', [who], 2)
  assert.deepEqual((await node.http.batch({ requests: [call, read] })).map(x => x.result), [direct, '0x2a'])
  assert(node.devtools.revert({ id: mark }))
  assert.equal(await node.mcp.invoke(read), '0x0')
  const socket = new WebSocket('ws://127.0.0.1:' + handle.port)
  await once(socket, 'open')
  const reply = async payload => {
    const result = once(socket, 'message')
    socket.send(JSON.stringify(payload))
    return JSON.parse((await result)[0])
  }
  assert.equal((await reply(call)).result, direct)
  const id = (await reply(packet('eth_subscribe', ['newHeads']))).result
  const update = once(socket, 'message')
  deliver({ number: '0x2' })
  assert.deepEqual(JSON.parse((await update)[0]).params, { subscription: id, result: { number: '0x2' } })
  assert.equal((await reply(packet('eth_unsubscribe', [id]))).result, true)
  assert.equal(subscriptions, 0)
  await reply(packet('eth_subscribe', ['newHeads']))
  const ended = once(socket, 'close')
  await node.server.close({ handle })
  await ended
  assert.equal(subscriptions, 0)
})

test('Effect scope finalizes resources and the same injected chain is visible through all entry points', async t => {
  const { load, assemble } = await architecture(t, 'effect-repository')
  const { scoped } = await load('effect_backend.js')
  let closed = 0
  const open = async () => ({ close() { closed++ } })
  await Effect.runPromise(Effect.scoped(scoped({}, { open })))
  assert.equal(closed, 1)
  const node = { request: async req => req.method === 'eth_getBalance' ? '0x2a' : '0xc' }
  const client = assemble({ node })
  assert.equal(await Effect.runPromise(client.effect_eth.balance({ address: who })), 42n)
  const h = await Effect.runPromise(client.effect_server.listen({}))
  try {
    const response = await fetch('http://127.0.0.1:' + h.port, { method: 'POST', body: JSON.stringify(packet('eth_chainId')) })
    assert.equal((await response.json()).result, await Effect.runPromise(client.effect_transport.request(packet('eth_chainId'))))
  } finally {
    await Effect.runPromise(client.effect_server.close({ handle: h }))
  }
})
