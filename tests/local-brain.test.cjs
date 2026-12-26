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
      content: 'احسب ٧٥ ÷ ٣\\n\\nتوجيه مهارة جوكر الحالية: مساعد عام. افهم الهدف وقسّمه إلى خطوات صغيرة.'
    }]
  });
  assert.equal(result.reply, 'الناتج: 25');
});
