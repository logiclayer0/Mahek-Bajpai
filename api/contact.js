const nodemailer = require('nodemailer');

function redirect(res, sent) {
  const siteUrl = process.env.SITE_URL || 'https://mahek-bajpai.vercel.app';
  res.writeHead(303, { Location: `${siteUrl}/?sent=${sent ? '1' : '0'}#contact` });
  res.end();
}

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).send('Method not allowed');
  }

  const body = req.body || {};
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim();
  const message = String(body.message || '').trim();

  // Ignore automated submissions if the optional honeypot is present.
  if (body._gotcha) return redirect(res, true);

  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return redirect(res, false);
  }

  const user = process.env.GMAIL_USER;
  const appPassword = process.env.GMAIL_APP_PASSWORD;
  if (!user || !appPassword) {
    console.error('Contact form email environment variables are not configured.');
    return redirect(res, false);
  }

  const role = String(body.role || '').trim();
  const projectDetails = String(body.project_details || '').trim();
  const formType = String(body.form_type || 'Contact').trim();
  const text = [
    `Name: ${name}`,
    `Email: ${email}`,
    `Inquiry type: ${formType}`,
    role && `Role: ${role}`,
    projectDetails && `Project details: ${projectDetails}`,
    '',
    'Message:',
    message
  ].filter(Boolean).join('\n');

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass: appPassword }
    });

    await transporter.sendMail({
      from: `Portfolio Contact <${user}>`,
      to: user,
      replyTo: email,
      subject: `Portfolio: ${formType} from ${name}`,
      text,
      html: `<pre style="font-family:Arial,sans-serif;white-space:pre-wrap">${escapeHtml(text)}</pre>`
    });

    return redirect(res, true);
  } catch (error) {
    console.error('Contact form email could not be sent:', error.message);
    return redirect(res, false);
  }
};
