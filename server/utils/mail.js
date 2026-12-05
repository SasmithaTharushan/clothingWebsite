import nodemailer from 'nodemailer';

// Order emails are off until SMTP_USER and SMTP_PASS are set (for Gmail, an app password).
const enabled = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

/**
 * By default only the sending address is emailed, because anyone can sign up with
 * someone else's address. MAIL_ALLOW lists more addresses, or "*" for anyone.
 */
export function mayEmail(to) {
  const address = String(to || '').trim().toLowerCase();
  const allowed = `${process.env.MAIL_ALLOW || ''},${process.env.SMTP_USER || ''}`
    .toLowerCase()
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return address.includes('@') && (allowed.includes('*') || allowed.includes(address));
}

export function orderMessage(order) {
  const items = order.items.map((i) => `${i.quantity} x ${i.name} (${i.size})`);
  const headline =
    order.status === 'Placed' ? 'We have received your order.' : `Your order is now: ${order.status}.`;
  return {
    subject: `Order ${order.orderNo}: ${order.status}`,
    text: [headline, '', ...items, '', `Total: Rs. ${order.total}`, '', 'Piyarathna Tex'].join('\n'),
  };
}

function gmailTransport() {
  const port = Number(process.env.SMTP_PORT) || 465;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS.replace(/\s/g, '') },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });
}

/** Emails the customer about their order. Never throws: an order must not fail because email did. */
export async function sendOrderEmail(order, to, transport) {
  if (!enabled() || !mayEmail(to)) return false;
  try {
    await (transport || gmailTransport()).sendMail({ from: process.env.SMTP_USER, to, ...orderMessage(order) });
    return true;
  } catch (err) {
    console.error('Order email failed:', err.code || 'unknown error');
    return false;
  }
}
