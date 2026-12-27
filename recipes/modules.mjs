import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import spec from './common.json' with { type: 'json' }
import { errors } from './effect.mjs'

export const profiles = {
  'repository-replay': { upstream: 'evmts/tevm', product: 'repository' },
  'effect-repository-replay': { upstream: 'evmts/tevm-effect', product: 'effect-repository' },
  default: { upstream: 'evmts/tevm' },
  effect: { upstream: 'evmts/tevm-effect' },
  repository: { upstream: 'evmts/tevm', generate: registry, verify: verifyRegistry },
  'effect-repository': { upstream: 'evmts/tevm-effect', generate: errors, verify: verifyErrors }
}

const metadata = 'packages/common/src/postQuantum.js'

function registry({ forks, firstAddress, precompiles } = spec) {
  const fork = ([name, [alias, ...eips]]) => [
    `\t${name}: {`,
    `\t\tname: '${name}',`,
    `\t\taliases: ['${alias}'],`,
    `\t\teips: [${eips.join(', ')}],`,
    `\t\teip8141: ${eips.includes(8141)},`,
    '\t},'
  ].join('\n')
  const address = (name, index) =>
    `\t${name}: /** @type {import('viem').Address} */ ('0x${(firstAddress + index).toString(16).padStart(40, '0')}'),`
  const table = (name, docs, rows) =>
    `/**\n * ${docs}\n */\nexport const POST_QUANTUM_${name} = /** @type {const} */ ({\n${rows.join('\n')}\n})\n`
  return { [metadata]: table('HARDFORKS',
    'Post-quantum hardfork progression shared across Voltaire, Guillotine, ZEVM, and TEVM.',
    Object.entries(forks).map(fork)) + '\n' + table('PRECOMPILES',
    'Opt-in post-quantum precompile addresses aligned across Voltaire, Guillotine,\n * Guillotine Mini, and ZEVM. Disabled on mainnet L1 hardforks by default.',
    precompiles.map(address)) }
}

async function verifyRegistry(dir) {
  const { POST_QUANTUM_HARDFORKS: forks, POST_QUANTUM_PRECOMPILES: addresses } =
    await import(pathToFileURL(join(dir, metadata)))
  assert.deepEqual(Object.keys(forks), ['osaka', 'amsterdam', 'bogota'])
  assert.deepEqual(Object.values(forks).flatMap(f => f.aliases), ['fusaka', 'glamsterdam', 'hegota'])
  assert.deepEqual(Object.values(forks).map(f => f.eip8141), [false, false, true])
  assert.deepEqual(forks.bogota.eips, [8141, 8250, 8288])
  assert.deepEqual(Object.keys(addresses), ['MLDSA44', 'MLDSA65', 'MLDSA87', 'NTT', 'LEAN_SPHINCS'])
  assert.deepEqual(Object.values(addresses).map(address => {
    assert.match(address, /^0x[0-9a-f]{40}$/)
    return BigInt(address)
  }), [512n, 513n, 514n, 515n, 516n])
  return { forks: 3, addresses: 5 }
}

async function verifyErrors(dir) {
  const compiler = fileURLToPath(new URL('../node_modules/.bin/vibelang', import.meta.url))
  writeFileSync(join(dir, 'tsconfig.json'), JSON.stringify({
    compilerOptions: {
      target: 'ES2022', module: 'NodeNext', strict: true, skipLibCheck: true, types: [],
      rootDir: 'src', outDir: 'build', noEmitOnError: true
    },
    include: ['src/*.vibe']
  }), { flag: 'wx' })
  execFileSync(compiler, ['-p', 'tsconfig.json'], { cwd: dir, stdio: 'inherit', timeout: 120000 })
  const m = await import(pathToFileURL(join(dir, 'build/errors.js')))
  const cases = [
    [-32700, 'JsonRpcParse'], [-32600, 'JsonRpcInvalidRequest'], [-32601, 'JsonRpcMethodNotFound'],
    [-32602, 'JsonRpcInvalidParams'], [-32010, 'ModeUnsupported'], [-32011, 'LightNotReady'],
    [-32014, 'ProofVerification'], [-32015, 'MalformedUpstreamProof'], [3, 'ExecutionReverted'],
    [-32000, 'GasCapExceeded', 'Gas Limit reached'], [-32000, 'JsonRpcInternal', 'unknown'],
    [42, 'ExecutionReverted', 'execution REVERTED', 3], [42, 'JsonRpcInternal', 'unknown']
  ]
  for (const [code, type, message = 'revert', expectedCode = code] of cases) {
    const error = m.classifyRpcError('eth_call', { code, message, data: '0x00' })
    assert(error instanceof m[type + 'Error'], type)
    const wire = m.toTransportError('http', 'eth_call', error)
    assert(wire instanceof m.TransportError)
    assert.equal(wire.code, expectedCode)
    assert.equal(wire.cause, error)
    assert.equal(wire.message, message)
    assert.equal(m.toTransportError('ws', undefined, wire), wire)
  }
  assert.equal(m.classifyRpcError('eth_call', { code: 3, message: 'revert', data: {} }).data, undefined)
  assert.equal(m.toTransportError('ws', undefined, new m.NodeClosedError({ operation: 'run' })).message,
    'Node is closed during run')
  assert.equal(m.toTransportError('ws', undefined, new Error('failure')).message, 'failure')
  return { compile: true, rpcRoundTrips: cases.length, rejectsNonStringRevertData: true, engineAndUnknown: true }
}
