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

test('local brain strips plural skill-router context from the calculation prompt', async () => {
  const result = await globalThis.JokerLocalBrain.generate({
    messages: [{
      role: 'user',
      content: 'احسب ٧٥ ÷ ٣\n\nتوجيه مهارات جوكر للمهمة الحالية: مساعد عام (general): افهم الهدف والقيود، وقسّم المهمة إلى خطوات قابلة للتحقق. هذه إرشادات توجيه وليست ادعاءً بوجود وكلاء أو أدوات منفصلة مكتملة.'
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

test('offline Program Studio recognizes more real business domains', async () => {
  const cases = [
    ['نظام مطعم لإدارة قائمة الطعام والطلبات والطاولات', 'قائمة الطعام'],
    ['نظام فندق لإدارة الغرف والنزلاء والحجوزات', 'الغرف'],
    ['نظام جيم لإدارة الأعضاء والاشتراكات والحضور', 'الاشتراكات'],
    ['نظام مكتبة لإدارة الكتب والإعارات', 'الإعارات'],
    ['نظام موارد بشرية لإدارة الموظفين والإجازات', 'الموظفون'],
    ['نظام ورشة صيانة لإدارة الأجهزة وأوامر الإصلاح', 'أوامر الصيانة'],
    ['نظام توصيل وشحن لإدارة الشحنات والمناديب', 'الشحنات']
  ];
  for (const [idea, expectedPage] of cases) {
    const result = await globalThis.JokerLocalBrain.generate({
      task: 'program-spec',
      messages: [{ role: 'user', content: 'فكرة التطبيق المطلوب تنفيذها: ' + idea }]
    });
    const spec = JSON.parse(result.reply);
    assert.ok(spec.pages.includes(expectedPage), idea + ' should include ' + expectedPage);
    assert.ok(spec.fields.length >= 6, idea + ' should include useful domain fields');
    if (expectedPage === 'قائمة الطعام') assert.ok(spec.fields.some(field => field.type === 'checkbox'));
    if (expectedPage === 'الغرف') assert.ok(spec.fields.some(field => field.name === 'تاريخ الوصول'));
    if (expectedPage === 'الشحنات') assert.ok(spec.fields.some(field => field.type === 'tel'));
  }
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
