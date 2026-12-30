// Plain JS adapter for the GoDaddy Node.js Hosting gateway.
const EMAIL_GATEWAY_URL = 'http://127.0.0.1:2525/api/email/send';

async function sendEmail({ to, subject, text, html }) {
  const response = await fetch(EMAIL_GATEWAY_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ to: [to], subject, text, html }),
    signal: AbortSignal.timeout(30000)
  });
  const result = await response.json();
  if (!response.ok || !result.success || !result.messageId) {
    throw new Error('Email gateway rejected delivery (HTTP ' + response.status + ')');
  }
  return { messageId: result.messageId };
}
module.exports = { sendEmail };
