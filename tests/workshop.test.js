import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'

const read = file => readFileSync(file, 'utf8')
const walk = dir => readdirSync(dir, { recursive:true, withFileTypes:true })
  .filter(e => e.isFile()).map(e => join(e.parentPath, e.name))

test('companion files match the pinned Git blobs and local adaptations', () => {
  const sources = JSON.parse(read('companions/sources.json'))
  const expected = new Set(['companions/sources.json'])
  for (const { commit, files, localOverrides = {} } of Object.values(sources)) {
    assert.match(commit, /^[a-f0-9]{40}$/)
    for (const path of Object.keys(localOverrides)) assert(Object.hasOwn(files,path))
    for (const [path,original] of Object.entries(files)) {
      const file = 'companions/' + path
      const bytes = readFileSync(file)
      const hash = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex')
      assert.match(original, /^[a-f0-9]{40}$/)
      assert.equal(hash, localOverrides[path] ?? original, file)
      expected.add(file)
    }
  }
  for (const file of walk('companions').filter(f => !/\.py[co]$/.test(f))) {
    assert(expected.has(file.replaceAll('\\','/')), 'Missing provenance for ' + file)
  }
})

test('workshop and companion guides resolve their local references', () => {
  const guides = [...walk('skills'), ...walk('companions')].filter(f => f.endsWith('.md'))
  for (const path of [...guides,'README.md','THIRD_PARTY.md']) {
    for (const [,href] of read(path).matchAll(/\]\(([^)]+)\)/g)) {
      if (/^(?:https?:|#)/.test(href)) continue
      assert(existsSync(resolve(dirname(path), href.split('#')[0])), path + ' -> ' + href)
    }
  }
})

test('install keeps existing skills and adds only selected packages with their licenses', t => {
  const parent = realpathSync(tmpdir())
  const temp = mkdtempSync(join(parent, 'anymechs-skills-'))
  t.after(() => {
    assert.equal(dirname(realpathSync(temp)), parent)
    assert.equal(realpathSync(temp), temp)
    rmSync(temp, { recursive:true })
  })
  const run = (...args) => execFileSync(process.execPath,['tools/install.mjs', temp, ...args])
  run()
  const core = ['anymechs','anymechs-motion','anymechs-stl']
  assert.deepEqual(readdirSync(temp).sort(), core)
  const marker = join(temp, 'anymechs', 'SKILL.md')
  const modified = read(marker) + '\nLocal addition\n'
  writeFileSync(marker, modified)
  run('--companions')
  assert.equal(read(marker), modified)
  assert.deepEqual(readdirSync(temp).sort(), [...core, 'anymachine-hero','hero-target-loop','anypainter-texturing'].sort())
  run('--performance')
  assert(existsSync(join(temp, 'anymechs-performance/scripts/lighten.js')))
  assert(!existsSync(join(temp, 'anymechs-patina')))
  run('--patina')
  assert(existsSync(join(temp, 'anymechs-patina/scripts/pack_viewer_maps.py')))
  for (const name of readdirSync(temp)) {
    const guide = read(join(temp,name,'SKILL.md'))
    assert.equal(guide.match(/^name: (.+)$/m)?.[1], name)
    const description = guide.match(/^description: (.+)$/m)?.[1]
    assert(description && description.length <= 1024)
    assert.match(read(join(temp,name,'LICENSE')), /MIT License/)
  }
  assert(!walk(temp).some(f => f.includes('__pycache__')))
  assert(existsSync(join(temp, 'anypainter-texturing/schemas/weathering_schema.py')))
  assert(existsSync(join(temp, 'anymechs-stl/scripts/read-pack.mjs')))
})
