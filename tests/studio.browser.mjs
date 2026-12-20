import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { withPage } from '../tools/browser.mjs'
import { CHASSIS_NAMES } from '../src/rig.js'
import { frames } from '../src/catalog.js'

const offline = process.argv.includes('--offline')
const out = offline ? 'results/offline' : 'results/viewer'
mkdirSync(out,{recursive:true})
await withPage(offline ? 'results/AnyMechs.html' : '', async page => {
  const turn = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))))
  const click = async selector => {
    await page.locator(selector).click({ timeout:10000 })
    await turn()
  }
  const still = async name => {
    await turn()
    const bytes = await page.screenshot({ path:out+'/'+name+'.jpg', quality:94, fullPage:true })
    assert(bytes.length > 14000, 'Unexpectedly empty viewer')
  }
  await page.waitForSelector('body.ready', { timeout:45000 })
  await page.evaluate(() => Promise.all([...document.images].map(img => img.decode())))
  await turn()
  assert.equal(await page.locator('nav button').count(),20)
  for (const [width,height] of [[1600,960],[1440,900],[1280,720],[1024,768],[390,850]]) {
    await page.setViewportSize({width,height})
    await turn()
    const metrics = await page.evaluate(() => {
      const side = document.querySelector('aside')
      const deck = document.querySelector('nav').getBoundingClientRect()
      const selected = document.querySelector('nav [aria-current=true]').getBoundingClientRect()
      return { width:document.body.scrollWidth, gap:side.scrollHeight-side.clientHeight,
        visible:selected.x >= deck.x-1 && selected.right<=deck.right+1 }
    })
    assert(metrics.width<=width && metrics.gap<=1 && metrics.visible,JSON.stringify({width,...metrics}))
    await still('studio-'+width)
  }
  await click('.next')
  assert.equal(await page.locator('#chassis').textContent(),'Sovereign')
  await click('.prev')
  await page.setViewportSize({width:1440,height:900})
  const capture = async () => {
    const download = page.waitForEvent('download',{timeout:10000})
    await click('#save')
    const bytes = readFileSync(await (await download).path())
    assert.equal(bytes.subarray(1,4).toString(),'PNG')
    assert(bytes.length > 100000,'Empty canvas export')
    return createHash('sha256').update(bytes).digest('hex')
  }
  const paint = await capture()
  await click('[data-mode=clay]')
  await click('[data-view=port]')
  await still('port-clay')
  assert.notEqual(await capture(),paint)
  await click('[data-mode=wire]')
  await click('[data-view=top]')
  await click('[data-finish="3"]')
  assert.equal(await page.locator('[data-mode=paint]').getAttribute('aria-pressed'),'true')
  await click('#reset')
  const newFinish = await capture()
  assert.notEqual(newFinish,paint)
  await page.selectOption('#fit','RMP-B')
  assert.equal(await page.textContent('#code'),'RMP-B')
  for(let i=1; i<=4; i++) await click('#mounts button:nth-child('+i+')')
  await click('[data-action=walk]')
  await click('#spin')
  await turn()
  await click('#spin')
  await click('[data-view=starboard]')
  await still('breach')
  await click('[data-action=run]')
  await click('[data-action=fall]')
  await page.waitForFunction(() => [...document.querySelectorAll('#mounts button')].every(b=>b.disabled))
  await page.waitForTimeout(3300)
  await still('fall')
  await click('[data-action=idle]')
  await click('#reset')
  assert.equal(await page.locator('#mounts button:enabled').count(), 4)
  for (const [i,name] of CHASSIS_NAMES.entries()) {
    await page.getByRole('button',{name,exact:true}).click({timeout:12000})
    await turn()
    assert.equal(await page.textContent('#chassis'),name)
    assert.equal(await page.textContent('#code'),frames[i].variants[0].name)
    assert.equal(await page.locator('#fit option').count(),3)
    assert.equal(await page.locator('#mounts button').count(),4)
  }
  console.log(await page.textContent('#backend'), '20 chassis, 5 viewport sizes, 4 mounts, motions, finishes, refit, PNG export')
},{built:true, offline})
