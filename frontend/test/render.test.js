// Renders every page the way the browser does. A build can succeed while a page crashes as soon as it opens.
const { after, before, test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

let vite
let createElement
let renderToString
before(async () => {
  const { createServer } = await import('vite')
  vite = await createServer({ root: path.join(__dirname, '..'), server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' })
  ;({ createElement } = require('react'))
  ;({ renderToString } = require('react-dom/server'))
})
after(() => vite.close())

test('the app opens with the overview', async () => {
  const { default: App } = await vite.ssrLoadModule('/src/App.jsx')
  const html = renderToString(createElement(App))
  assert.match(html, /Overview Home/)
  assert.match(html, /Smart Grid Operations Hub/)
})

const pages = fs.readdirSync(path.join(__dirname, '../src/pages')).filter(file => file.endsWith('.jsx'))
for (const file of pages) test(`${file} renders before any data arrived`, async () => {
  const module = await vite.ssrLoadModule(`/src/pages/${file}`)
  const Page = module[path.basename(file, '.jsx')]
  assert.ok(renderToString(createElement(Page, { list: [], recs: [], latest: null, pred: null, bill: null, peakHours: null, anomaly: null, setPage() {}, onChange() {} })).length > 100)
})
