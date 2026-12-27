import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { profiles } from '../recipes/modules.mjs'
import { build, inventory, summary } from '../tools/prove.mjs'

test('origin, exact byte matches, behavior and repeatability are independent', () => {
  const target = { files: new Map([['a', '1'], ['b', '2'], ['c', '3']]) }
  const files = new Map([['a', '1'], ['b', 'x'], ['d', '4']])
  const first = { files, generated: ['a'], reused: ['b'], copied: ['d'], checks: { passed: true } }
  const result = inventory('repository', target, first, { files: target.files, checks: null })
  assert.deepEqual(result.identical, ['a'])
  assert.deepEqual(result.missing, ['c'])
  assert.deepEqual(result.divergent, ['b'])
  assert.deepEqual(result.additional, ['d'])
  assert.equal(result.repeat.passed, false)
  assert.equal(result.behavior.passed, false)
  assert.equal(result.sourceParity, false)
  assert.equal(summary(result).missing, 1)
  assert.throws(() => inventory('repository', target, { ...first, copied: ['a'] }, first), /duplicate origin/)
})

for (const [name, profile] of Object.entries(profiles)) {
  test(name + ' matches the published source IDs and behavior without an upstream checkout', async t => {
    const proof = JSON.parse(readFileSync(new URL(`../docs/regeneration/${name}.json`, import.meta.url), 'utf8'))
    assert.equal(proof.upstream, profile.upstream)
    assert.equal(proof.profile, name)
    assert.match(proof.revision, /^[a-f0-9]{40}$/)
    assert(proof.behavior.passed && proof.repeat.passed)
    assert.equal(proof.missing + proof.divergent.length + proof.identical.length, proof.counts.upstream)
    assert.equal(proof.generated.length + proof.reused.length + proof.copied.length, proof.counts.output)
    mkdirSync('.vibe', { recursive: true })
    const run = mkdtempSync('.vibe/proof-test-')
    t.after(() => rmSync(run, { recursive: true, force: true }))
    const result = await build(name, join(run, 'clean'))
    assert.deepEqual(result.checks, proof.behavior.first)
    assert.deepEqual(result.compilerOutputs, proof.compilerOutputs)
    assert.deepEqual(result.generated ?? [], proof.generated)
    assert.deepEqual(result.reused ?? [], proof.reused)
    assert.equal(result.files.size, proof.counts.output)
    for (const [file, id] of result.files) {
      assert.equal(id, proof.blobs[file].output)
      if (profile.generate) assert.equal(id, proof.blobs[file].upstream)
    }
    if (profile.generate) {
      await assert.rejects(build(name, join(run, 'clean')), /EEXIST/)
      const second = await build(name, join(run, 'another'))
      assert.deepEqual(second.files, result.files)
      assert.deepEqual(second.checks, result.checks)
    }
  })
}
