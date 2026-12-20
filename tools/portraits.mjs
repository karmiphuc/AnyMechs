import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CHASSIS_NAMES } from '../src/rig.js'
import { withPage } from './browser.mjs'

const dest = resolve(process.argv[2] || 'results/portraits')
mkdirSync(dest, { recursive:true })
await withPage('tools/review.html', async page => {
  await page.waitForFunction(() => !!window.portraits)
  for (const [index, name] of CHASSIS_NAMES.entries()) {
    const data = await page.evaluate(i => window.portraits(i), index)
    if (!data.startsWith('data:image/webp;base64,')) throw new Error('WebP capture failed')
    writeFileSync(resolve(dest, index + '.webp'), Buffer.from(data.split(',')[1], 'base64'), { flag:'wx' })
    console.log(index, name)
  }
})
