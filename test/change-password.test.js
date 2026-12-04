import { test, mock, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import User from '../server/models/User.js';
import { changePassword } from '../server/controllers/userController.js';

async function change(currentPassword, newPassword) {
  const user = { password: await bcrypt.hash('oldpass123', 4), resetCodeHash: 'x', saved: false };
  user.save = async () => { user.saved = true; };
  mock.method(User, 'findById', async () => user);
  const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  await changePassword({ userId: '1', body: { currentPassword, newPassword } }, res);
  return { res, user };
}

afterEach(() => mock.restoreAll());

test('a signed-in user can change their password', async () => {
  const { res, user } = await change('oldpass123', 'newpass456');
  assert.equal(res.body.success, true);
  assert.equal(await bcrypt.compare('newpass456', user.password), true);
  assert.equal(user.resetCodeHash, null);
});

test('the current password must be right', async () => {
  const { res, user } = await change('wrong', 'newpass456');
  assert.equal(res.code, 400);
  assert.equal(user.saved, false);
});

test('weak or unchanged passwords are refused', async () => {
  assert.equal((await change('oldpass123', 'short')).res.code, 400);
  mock.restoreAll();
  assert.equal((await change('oldpass123', 'oldpass123')).res.code, 400);
});
