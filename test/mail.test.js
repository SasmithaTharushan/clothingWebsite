import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import nodemailer from 'nodemailer';
import { mayEmail, sendOrderEmail } from '../server/utils/mail.js';

const order = { orderNo: 'ORD-1', status: 'Shipped', total: 1570, items: [{ quantity: 1, name: 'Linen shirt', size: 'M' }] };

beforeEach(() => {
  process.env.SMTP_USER = 'shop@example.com';
  process.env.SMTP_PASS = 'app password';
  delete process.env.MAIL_ALLOW;
});

test('only the sending address is emailed by default', () => {
  assert.equal(mayEmail('Shop@example.com'), true);
  assert.equal(mayEmail('stranger@example.com'), false);
  process.env.MAIL_ALLOW = '*';
  assert.equal(mayEmail('stranger@example.com'), true);
});

test('the email describes the order', async () => {
  let sent;
  const real = nodemailer.createTransport({ jsonTransport: true });
  const transport = { sendMail: async (m) => { sent = JSON.parse((await real.sendMail(m)).message); } };
  assert.equal(await sendOrderEmail(order, 'shop@example.com', transport), true);
  assert.equal(sent.subject, 'Order ORD-1: Shipped');
  assert.match(sent.text, /1 x Linen shirt \(M\)/);
});

test('nothing is sent without settings, and failures do not throw', async () => {
  const broken = { sendMail: async () => { throw new Error('down'); } };
  assert.equal(await sendOrderEmail(order, 'shop@example.com', broken), false);
  delete process.env.SMTP_PASS;
  assert.equal(await sendOrderEmail(order, 'shop@example.com', broken), false);
});
