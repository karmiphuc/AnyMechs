import { chromium } from 'playwright-core'
import { createServer, preview } from 'vite'
import { pathToFileURL } from 'node:url'

export async function withPage(path, task, { built = false, offline = false } = {}) {
  const opts = { host: '127.0.0.1', port: 0 }
  const server = offline ? null : built ? await preview({ preview: opts, logLevel:'error' })
    : await createServer({ server: { ...opts, watch: null, hmr: false }, logLevel: 'error' })
  let browser
  try {
    if (server && !built) await server.listen()
    const launch = process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN }
      : { channel: process.env.BROWSER || 'chrome' }
    browser = await chromium.launch(launch)
    const page = await browser.newPage({ viewport: { width: 1600, height: 960 } })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
    if (offline) {
      await page.context().setOffline(true)
      page.on('request', r => {
        if (/^https?:/.test(r.url())) errors.push('External request ' + r.url())
      })
    }
    await page.goto(offline ? pathToFileURL(path).href : server.resolvedUrls.local[0] + path)
    const result = await task(page)
    if (errors.length) throw new Error(errors.join('\n'))
    return result
  } finally {
    await browser?.close()
    await server?.close()
  }
}
