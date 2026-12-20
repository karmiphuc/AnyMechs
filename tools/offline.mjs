import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { steelMaps } from '../src/assets.js'
import { CHASSIS_NAMES } from '../src/rig.js'

const read = path => readFileSync('dist/' + path)
const text = path => read(path).toString('utf8')
const uri = (path, mime) => 'data:' + mime + ';base64,' + read(path).toString('base64')
const embed = {}
for (const map of steelMaps) {
  const path = 'material/' + map + '.jpg'
  embed[path] = uri(path, 'image/jpeg')
}
for (const i of CHASSIS_NAMES.keys()) {
  const path = 'portraits/' + i + '.webp'
  embed[path] = uri(path, 'image/webp')
}

const notices = ['NOTICE', 'anymechs', 'three', 'barlow-condensed', 'ibm-plex-mono']
  .map(name => text('licenses/' + name + '.txt')).join('\n\n')
assert(!/<\/script/i.test(notices))
const html = text('index.html')
  .replaceAll('./mark.svg', uri('mark.svg', 'image/svg+xml'))
  .replace(/<link rel="stylesheet"[^>]*href="\/(assets\/[\w.-]+\.css)">/, (_, path) => {
    const css = text(path).replace(/url\(["']?\/(assets\/[\w.-]+\.(woff2?))["']?\)/g,
      (_, file, ext) => 'url(' + uri(file, 'font/' + ext) + ')')
    return '<style>' + css + '</style>'
  })
  .replace(/<script type="module"[^>]*src="\/(assets\/[\w.-]+\.js)"><\/script>/, (_, path) =>
    '<script id="licenses" type="text/plain">\n' + notices + '\n</script>\n' +
    '<script id="embedded-assets" type="application/json">' + JSON.stringify(embed) + '</script>\n' +
    '<script type="module">' + text(path).replace(/<\/script/gi, '<\\/script') + '</script>')
assert(html.includes('id="embedded-assets"') && html.includes('<style>'))
assert(!/(?:src|href)="\/assets\/|url\(["']?\/assets\//.test(html), 'Unexpected external build asset')
mkdirSync('results', {recursive:true})
writeFileSync('results/AnyMechs.html', html)
console.log('Standalone viewer in results/AnyMechs.html,', Buffer.byteLength(html), 'bytes')
