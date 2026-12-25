const assert = require('node:assert/strict')
const fs = require('node:fs')
const read = name => fs.readFileSync('evidence/' + name, 'utf8').trim()
const rows = read('views.txt').split(/\r?\n/)
const routes = ['landing', 'lab', 'results', 'dashboard', 'challenges', 'generate', 'guides']
const missing = new Set([390, 768, 1366, 1920, 683].flatMap(w => routes.map(r => w + ' #/' + r)))
for (const row of rows) {
  const [width, route, pageWidth, height] = row.split(/\s+/)
  assert(missing.delete(width + ' ' + route), row)
  assert(+pageWidth >= +width && +height > 0, row)
}
assert.equal(missing.size, 0)
assert.match(read('baseline.txt'), /checked: 64512, failures: 0/)
console.log('Baseline evidence verified for 7 routes across 5 viewport sizes.')
