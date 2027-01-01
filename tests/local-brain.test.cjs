const test = require('node:test');
const assert = require('node:assert/strict');

require('../joker-local-brain.js');

test('local brain exports generate()', () => {
  assert.equal(typeof globalThis.JokerLocalBrain?.generate, 'function');
});

test('Arabic digits and division: ٧٥ ÷ ٣ = ٢٥', async () => {
  const result = await globalThis.JokerLocalBrain.generate({
    messages: [{ role: 'user', content: '٧٥ ÷ ٣' }]
  });
  assert.equal(result.reply, 'الناتج: 25');
});

test('multiplication and parentheses: 12 × (3 + 2) = 60', async () => {
  const result = await globalThis.JokerLocalBrain.generate({
    messages: [{ role: 'user', content: '12 × (3 + 2)' }]
  });
  assert.equal(result.reply, 'الناتج: 60');
});

test('division by zero is not reported as a valid calculation', async () => {
  const result = await globalThis.JokerLocalBrain.generate({
    messages: [{ role: 'user', content: '12 ÷ 0' }]
  });
  assert.notEqual(result.reply, 'الناتج: Infinity');
});


test('local brain ignores injected memory and skill context when parsing the user request', async () => {
  const result = await globalThis.JokerLocalBrain.generate({
    messages: [{
      role: 'user',
      content: 'احسب ٧٥ ÷ ٣\n\nتوجيه مهارة جوكر الحالية: مساعد عام. افهم الهدف وقسّمه إلى خطوات صغيرة.'
    }]
  });
  assert.equal(result.reply, 'الناتج: 25');
});

test('offline program specs recognize inventory and build useful domain pages and fields', async () => {
  const result = await globalThis.JokerLocalBrain.generate({
    task: 'program-spec',
    messages: [{ role: 'user', content: 'فكرة التطبيق المطلوب تنفيذها: نظام إدارة مخزون وموردين' }]
  });
  const spec = JSON.parse(result.reply);
  assert.equal(result.model, 'local-spec-v2');
  assert.ok(spec.pages.includes('المنتجات'));
  assert.ok(spec.pages.includes('حركة المخزون'));
  assert.ok(spec.fields.some(field => field.name === 'الكمية المتاحة'));
  assert.ok(spec.fields.some(field => field.name === 'حد إعادة الطلب'));
});

test('offline program specs recognize school management', async () => {
  const result = await globalThis.JokerLocalBrain.generate({
    task: 'program-spec',
    messages: [{ role: 'user', content: 'فكرة التطبيق المطلوب تنفيذها: نظام مدرسة لإدارة الطلاب والحضور والدرجات' }]
  });
  const spec = JSON.parse(result.reply);
  assert.ok(spec.pages.includes('الطلاب'));
  assert.ok(spec.pages.includes('الحضور'));
  assert.ok(spec.fields.some(field => field.name === 'الدرجة'));
});


test('offline fallback ignores the injected local-memory context when classifying the user request', async () => {
  const result = await globalThis.JokerLocalBrain.generate({
    messages: [{
      role: 'user',
      content: `اختبار انقطاع الشبكة: رد محلي فقط.\n\nملاحظات من ذاكرة جوكر المحلية، حفظها المستخدم صراحةً. استخدمها كسياق مساعد فقط: حقيقة محفوظة للاختبار`
    }]
  });
  assert.match(result.reply, /^أنا شغال محليًا/);
  assert.match(result.reply, /اختبار انقطاع الشبكة/);
});

test('server API and frontend regression suite passes', () => {
  const { spawnSync } = require('node:child_process');
  const path = require('node:path');
  const root = path.resolve(__dirname, '..');
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  if (process.env.CI) {
    const install = spawnSync('npm', ['install', '--no-save', 'playwright'], {
      cwd: root, encoding: 'utf8', timeout: 120000
    });
    assert.equal(install.status, 0, (install.stdout || '') + (install.stderr || ''));
    const browserInstall = spawnSync('npx', ['playwright', 'install', 'chromium'], {
      cwd: root, encoding: 'utf8', timeout: 180000
    });
    assert.equal(browserInstall.status, 0, (browserInstall.stdout || '') + (browserInstall.stderr || ''));
  }
  const result = spawnSync('npm', ['test'], {
    cwd: path.resolve(root, 'server'),
    encoding: 'utf8',
    timeout: 240000,
    env
  });
  assert.equal(result.error, undefined, result.error?.message || 'server test process failed to start');
  assert.equal(result.status, 0, (result.stdout || '') + '\n' + (result.stderr || ''));
  const summary = String(result.stdout || '').match(/# tests (\d+)/);
  const passed = String(result.stdout || '').match(/# pass (\d+)/);
  const failed = String(result.stdout || '').match(/# fail (\d+)/);
  assert.ok(summary && Number(summary[1]) >= 10, 'server test discovery did not execute the regression suite: ' + (result.stdout || '') + (result.stderr || ''));
  assert.ok(passed && failed, 'server test summary was not reported');
  assert.equal(Number(failed[1]), 0, result.stdout);
  console.log('SERVER_REGRESSION_SUMMARY ' + JSON.stringify({ tests: Number(summary[1]), passed: Number(passed[1]), failed: Number(failed[1]) }));
  for (const expected of [
    'assistant replies are appended to the conversation captured',
    'Mimo chat controller is loaded and initialized',
    'provider credentials are read only by the central provider-key module',
    'home links projects and system data from the main entry point'
  ]) assert.ok(result.stdout.includes(expected), 'missing server regression test: ' + expected);
});


test('unary minus has lower precedence than exponentiation: -2^2 = -4', async () => {
  const result = await globalThis.JokerLocalBrain.generate({
    messages: [{ role: 'user', content: '-2^2' }]
  });
  assert.equal(result.reply, 'الناتج: -4');
});

test('negative exponents are supported: 2^-3 = 0.125', async () => {
  const result = await globalThis.JokerLocalBrain.generate({
    messages: [{ role: 'user', content: '2^-3' }]
  });
  assert.equal(result.reply, 'الناتج: 0.125');
});

test('exponentiation remains right-associative: 2^3^2 = 512', async () => {
  const result = await globalThis.JokerLocalBrain.generate({
    messages: [{ role: 'user', content: '2^3^2' }]
  });
  assert.equal(result.reply, 'الناتج: 512');
});


test('local calculator ignores injected conversation-style instructions after the actual request', async () => {
  const result = await globalThis.JokerLocalBrain.generate({
    messages: [{
      role: 'user',
      content: 'احسب ٧٥ ÷ ٣\n\nتعليمات أسلوب الحوار: افهم العامية المصرية والمقصود من سياق المحادثة، واربط الإجابة بالاتفاقات السابقة.'
    }]
  });
  assert.equal(result.reply, 'الناتج: 25');
});

test('offline builder refuses fake small apps and games instead of presenting them as complete projects', async () => {
  for (const task of ['creator', 'game-html']) {
   const result = await globalThis.JokerLocalBrain.generate({
    task,
    messages: [{ role: 'user', content: 'أنشئ لعبة كبيرة كاملة أو تطبيقًا كاملًا' }]
   });
   assert.equal(result.model, 'offline-builder-unavailable');
   assert.match(result.reply, /لن أنشئ نموذجًا صغيرًا بديلًا/);
   assert.doesNotMatch(result.reply, /<!doctype html/i);
  }
  assert.throws(() => globalThis.JokerLocalBrain.buildProject('لعبة'), /لن أستبدل طلبك بنموذج صغير/);
});


test('local memory search handles Arabic diacritics and alef variants', () => {
  require('../joker-memory.js');
  const values = new Map();
  const storage = {
    getItem: key => values.get(key) || null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const memory = globalThis.JokerMemory.create({ storage });
  memory.remember('إدارة المَشْرُوع محفوظة');
  assert.equal(memory.search('ادارة المشروع').length, 1);
  assert.equal(memory.search('إدارة المـشروع').length, 1);
  assert.equal(memory.search('مختلف').length, 0);
});
