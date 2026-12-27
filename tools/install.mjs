import { constants, copyFileSync, cpSync, mkdirSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'

const { positionals, values } = parseArgs({
  allowPositionals: true, options: { companions: { type:'boolean' }, performance: { type:'boolean' },
    patina: { type:'boolean' } }
})
if (positionals.length !== 1 || !positionals[0].trim()) {
  throw new Error('Usage: node tools/install.mjs <skills-directory> [--companions] [--performance] [--patina]')
}
const root = resolve(import.meta.dirname, '..')
const dest = resolve(positionals[0])
const sources = ['skills/anymechs','skills/anymechs-stl','skills/anymechs-motion']
if (values.performance) sources.push('skills/anymechs-performance')
if (values.patina) sources.push('skills/anymechs-patina')
if (values.companions) sources.push('companions/anymachine-hero',
  'companions/hero-target-loop','companions/anypainter-texturing')
mkdirSync(dest, { recursive:true })
for (const path of sources) {
  const target = join(dest, basename(path))
  try {
    mkdirSync(target)
  } catch (err) {
    if (err.code !== 'EEXIST') throw err
    console.log('Kept existing', target)
    continue
  }
  cpSync(resolve(root, path), target, {
    recursive:true, force:false, errorOnExist:true,
    filter: file => !/^(?:\.|__pycache__$)|\.py[co]$/i.test(basename(file))
  })
  if (path.startsWith('skills/')) {
    copyFileSync(join(root,'LICENSE'), join(target,'LICENSE'), constants.COPYFILE_EXCL)
  }
  console.log('Installed', target)
}
