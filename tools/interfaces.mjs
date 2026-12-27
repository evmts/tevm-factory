// Make an isolated baseline for authors who want to replace all feature
// answers without changing the public contracts or trusting a new manifest.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { verifySeedDir } from '../factory/cache.mjs'

export function interfacesOnly(dest) {
  verifySeedDir('records', readFileSync('records.sha256', 'utf8').trim())
  const manifest = JSON.parse(readFileSync('records/manifest.json', 'utf8'))
  mkdirSync(dest, { mode: 0o700 })
  mkdirSync(join(dest, 'blobs'))
  for (const [key, entry] of Object.entries(manifest.entries)) {
    if (!['contracts-doc', 'contracts-test', 'contracts', 'rules'].includes(entry.stepId)) {
      delete manifest.entries[key]
      continue
    }
    for (const { sha256 } of entry.outputs) {
      copyFileSync(join('records', 'blobs', sha256), join(dest, 'blobs', sha256))
    }
  }
  writeFileSync(join(dest, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' })
  const { manifestSha256 } = verifySeedDir(dest)
  writeFileSync(dest + '.sha256', manifestSha256 + '\n', { flag: 'wx' })
  return { seedDir: dest, expectedSeedDigest: manifestSha256 }
}

if (import.meta.main) {
  if (!process.argv[2]) throw Error('Pass a new output path under .vibe')
  interfacesOnly(process.argv[2])
}
