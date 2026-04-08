const nodemailer = require('nodemailer');
const config = require('./config');

/**
 * Send outreach emails via SMTP using nodemailer.
 */

let transporter = null;

/** Initialize the SMTP transporter. */
function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: {
        user: config.smtp.user,
        pass: config.smtp.pass,
      },
    });
  }
  return transporter;
}

/** Send an email. Returns true on success, false on failure. */
async function sendEmail(to, subject, message) {
  try {
    const transport = getTransporter();

    const mailOptions = {
      from: `"${config.user.name}" <${config.smtp.user}>`,
      to,
      subject,
      text: message,
      html: message.replace(/\n/g, '<br>'),
    };

    const info = await transport.sendMail(mailOptions);
    console.log(`  [sender] email sent to ${to} (${info.messageId})`);
    return true;
  } catch (err) {
    console.error(`  [sender] failed to send to ${to}:`, err.message);
    return false;
  }
}

/** Verify SMTP connection. */
async function verifyConnection() {
  try {
    const transport = getTransporter();
    await transport.verify();
    console.log('[sender] SMTP connection verified');
    return true;
  } catch (err) {
    console.error('[sender] SMTP connection failed:', err.message);
    return false;
  }
}

module.exports = { sendEmail, verifyConnection };
