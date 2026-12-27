// Keep generation independent of the comparison target. Only read the
// reference Git tree after both builds and both behavioral checks finish.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { profiles } from '../recipes/modules.mjs'
import { recording } from './explorer.mjs'
import { compare, reference, snapshot } from './reproduce.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = file => JSON.parse(readFileSync(file, 'utf8'))
const digest = value => createHash('sha256').update(value).digest('hex')

function replay(profile, dest) {
  const workspace = join(dest, 'workspace')
  const product = profiles[profile].product ?? profile
  execFileSync(process.execPath, ['factory.mjs', 'ci', '--product', 'products/' + product + '.json', '--out', dest],
    { cwd: root, stdio: 'inherit', timeout: 180000 })
  const run = read(join(dest, 'run-report.json'))
  const ci = read(join(dest, 'ci-report.json'))
  const source = file => readFileSync(join(workspace, file), 'utf8')
  if (!profiles[profile].product) recording(profile, run, ci, {}, source)
  else {
    const config = read(join(root, 'products', product + '.json'))
    assert(run.scope === 'repository' && run.mode === 'replay' && !run.testsOnly)
    assert.equal(run.misses, 0)
    assert.equal(run.hits, 1 + 3 * Object.keys(config.files).length)
    assert.equal(run.journaledEvidenceCount, run.hits)
    assert.equal(ci.build, run.executionId)
    assert(ci.passed && ci.checks.compile && ci.checks.acceptance && ci.checks.unit >= Object.keys(config.files).length)
    assert.equal(new Set(run.steps.map(s => s.path)).size, run.hits)
    for (const step of run.steps) {
      assert.equal(step.cache, 'hit')
      assert.match(step.path, /^(settings\.json|(src|tests|docs)\/[a-z][a-z0-9_.-]+)$/)
      assert.equal(digest(source(step.path)), step.sha256)
    }
  }
  const files = snapshot(workspace)
  const reused = run.steps.filter(step => files.has(step.path)).map(step => step.path)
  return {
    files: new Map(reused.map(file => [file, files.get(file)])),
    reused,
    compilerOutputs: [...files.keys()].filter(p => !reused.includes(p)).sort(),
    checks: ci.checks
  }
}

export async function build(profile, dest) {
  assert(Object.hasOwn(profiles, profile), 'Unknown proof profile')
  const { generate, verify } = profiles[profile]
  if (!generate) return replay(profile, dest)
  mkdirSync(dest)
  const workspace = join(dest, 'workspace')
  mkdirSync(workspace)
  const sources = generate()
  for (const [file, text] of Object.entries(sources)) {
    assert.match(file, /^(?:[A-Za-z0-9_-]+\/)+[A-Za-z0-9_-]+\.(?:js|ts|vibe)$/)
    const path = join(workspace, file)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, text, { flag: 'wx' })
  }
  const files = snapshot(workspace)
  const generated = [...files.keys()].sort()
  assert.deepEqual(generated, Object.keys(sources).sort())
  let checks
  try {
    checks = await verify(workspace)
  } catch (error) {
    console.error('Behavior check failed', error)
    checks = null
  }
  const after = snapshot(workspace)
  for (const [file, hash] of files) assert.equal(after.get(file), hash, 'Changed source ' + file)
  return { files, generated, checks, compilerOutputs: [...after.keys()].filter(p => !files.has(p)).sort() }
}

export function inventory(profile, target, first, second) {
  const { files, generated = [], reused = [], copied = [], compilerOutputs = [] } = first
  assert.deepEqual([...generated, ...reused, ...copied].sort(), [...files.keys()].sort(), 'Unknown or duplicate origin')
  const { missing, extra: additional, changed: divergent, equal } = compare(target.files, files)
  const identical = [...files.keys()].filter(file => files.get(file) === target.files.get(file)).sort()
  const paths = { generated, reused, copied, identical, missing, divergent, additional }
  const counts = { upstream: target.files.size, output: files.size }
  for (const [kind, names] of Object.entries(paths)) counts[kind] = names.length
  const repeat = compare(files, second.files)
  return {
    schema: 'smithers/regeneration/1', profile, upstream: profiles[profile].upstream, revision: target.revision,
    scope: profiles[profile].generate ? 'module' : profiles[profile].product ? 'recorded-architecture' : 'recorded-example',
    counts, ...paths, compilerOutputs,
    blobs: Object.fromEntries([...files].sort().map(([file, output]) => [file, { output, upstream: target.files.get(file) ?? null }])),
    repeat: { ...repeat, passed: repeat.equal },
    behavior: { passed: Boolean(first.checks && second.checks), first: first.checks, second: second.checks },
    sourceParity: equal
  }
}

export function summary(report) {
  return { ...report, missing: report.missing.length, missingPathsSha256: digest(JSON.stringify(report.missing)) }
}

async function main([profile, dir, ...extra]) {
  if (!Object.hasOwn(profiles, profile) || !dir || extra.length) {
    throw Error(`Usage: node tools/prove.mjs <${Object.keys(profiles).join('|')}> <fetched-clone>`)
  }
  mkdirSync(join(root, '.vibe'), { recursive: true })
  const run = mkdtempSync(join(root, '.vibe', 'proof-' + profile + '-'))
  console.log('Evidence directory', run)
  const first = await build(profile, join(run, 'first'))
  const second = await build(profile, join(run, 'second'))
  const target = reference(resolve(dir), profiles[profile].upstream)
  const report = inventory(profile, target, first, second)
  for (const [file, data] of [['comparison.json', report], [profile + '.json', summary(report)]]) {
    writeFileSync(join(run, file), JSON.stringify(data, null, 2) + '\n', { flag: 'wx' })
  }
  console.log(profile, target.revision, report.counts, 'repeat', report.repeat.passed, 'behavior', report.behavior.passed)
  console.log(join(run, profile + '.json'))
  if (!report.repeat.passed || !report.behavior.passed) process.exitCode = 1
  else if (report.scope === 'module' && report.identical.length !== report.counts.output) process.exitCode = 2
  else if (process.env.REQUIRE_SOURCE_PARITY === '1' && !report.sourceParity) process.exitCode = 2
}
if (import.meta.main) await main(process.argv.slice(2))
