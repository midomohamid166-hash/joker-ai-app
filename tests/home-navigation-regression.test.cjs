const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'home.html'), 'utf8');
test('home allows digital store and design studio in both navigation paths', () => {
  const safe = html.match(/const safe=(\/[\s\S]*?\/\.test\(page\))/);
  const links = html.match(/const page=link\.pathname\.split\("\/"\)\.pop\(\);if\((\/[\s\S]*?\/\.test\(page\))/);
  assert.ok(safe && links, 'navigation matchers must exist');
  const regex = m => new RegExp(m[1].slice(1,m[1].lastIndexOf('/')));
  for (const page of ['store-digital.html','design-studio.html']) {
    assert.ok(html.includes('data-page="'+page+'"'));
    assert.ok(regex(safe).test(page), page+' missing from section routes');
    assert.ok(regex(links).test(page), page+' missing from frame routes');
  }
});
