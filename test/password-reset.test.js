import { test, mock, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import User from '../server/models/User.js';
import { forgotPassword } from '../server/controllers/userController.js';

async function requestCode(role, flag) {
  if (flag === undefined) delete process.env.DEMO_SHOW_OTP;
  else process.env.DEMO_SHOW_OTP = flag;
  mock.method(User, 'findOne', async () => ({ role, save: async () => {} }));
  let body;
  const res = { status() { return this; }, json(b) { body = b; return this; } };
  await forgotPassword({ body: { email: 'someone@example.com' } }, res);
  return body;
}

afterEach(() => mock.restoreAll());

test('the reset code is hidden by default', async () => {
  assert.equal((await requestCode('customer', undefined)).demoCode, undefined);
});

test('the reset code is hidden when demo mode is off', async () => {
  assert.equal((await requestCode('customer', 'false')).demoCode, undefined);
});

test('demo mode returns a customer code only when explicitly enabled', async () => {
  assert.match((await requestCode('customer', 'true')).demoCode, /^\d{6}$/);
});

test('staff codes are never returned, even in demo mode', async () => {
  assert.equal((await requestCode('admin', 'true')).demoCode, undefined);
});
