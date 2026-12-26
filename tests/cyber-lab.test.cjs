const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

test('cyber lab hashes files locally and persists audit checklist', async () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'cyber-lab.html'));
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/cyber-lab.html`);
    await page.locator('#makeHash').click();
    assert.match(await page.locator('#hashResult').innerText(), /e3b0c44298fc1c149afbf4c8996fb924/);

    await page.locator('#hashFile').setInputFiles({
      name: 'sample.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('abc')
    });
    await page.locator('#makeFileHash').click();
    await page.waitForFunction(() => document.querySelector('#hashResult')?.innerText.includes('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'));
    const fileResult = await page.locator('#hashResult').innerText();
    assert.match(fileResult, /sample\.txt/);
    assert.match(fileResult, /ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad/);

    const firstCheck = page.locator('#auditChecks input').first();
    await firstCheck.check();
    assert.match(await page.locator('#auditProgress').innerText(), /^1 من 8/);
    await page.reload();
    assert.equal(await page.locator('#auditChecks input').first().isChecked(), true);
    assert.match(await page.locator('#auditProgress').innerText(), /^1 من 8/);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
