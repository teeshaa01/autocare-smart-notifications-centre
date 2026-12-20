const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;

function getTransporter() {
  if (!env.isSmtpConfigured) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return transporter;
}

function buildEmailHtml({ user, notification }) {
  const vehicle = notification.vehicleInformation;
  const vehicleLine =
    vehicle && (vehicle.make || vehicle.model || vehicle.registrationNumber)
      ? `<p style="margin:12px 0;padding:10px 14px;background:#f1f5f9;border-radius:6px;color:#0f172a;font-size:13px;">
           <strong>Vehicle:</strong> ${[vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(' ')}
           ${vehicle.registrationNumber ? ` (${vehicle.registrationNumber})` : ''}
           ${vehicle.jobCardId ? ` • Job Card: ${vehicle.jobCardId}` : ''}
         </p>`
      : '';

  return `
    <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
      <div style="background:#0f172a;padding:18px 24px;color:#fff;">
        <h2 style="margin:0;font-size:18px;">AutoCare – Smart Notifications Centre</h2>
        <p style="margin:4px 0 0;font-size:12px;color:#94a3b8;">${notification.category}</p>
      </div>
      <div style="padding:24px;background:#ffffff;color:#1e293b;">
        <p style="margin-top:0;font-size:14px;">Hi ${user.name},</p>
        <h3 style="margin:8px 0;font-size:16px;color:#0f172a;">${notification.title}</h3>
        <p style="margin:8px 0 16px;font-size:14px;line-height:1.5;color:#475569;">${notification.message}</p>
        ${vehicleLine}
        <p style="margin:20px 0 0;font-size:12px;color:#64748b;">
          Manage your email, push, and in-app notification preferences anytime from your AutoCare dashboard.
        </p>
      </div>
    </div>
  `;
}

/**
 * Sends an email notification via Nodemailer SMTP when configured.
 * If SMTP credentials are absent, runs a development-safe mock adapter
 * and explicitly reports status: "simulated" (never "delivered").
 */
async function sendEmailNotification({ user, notification }) {
  const timestamp = new Date();
  const mailTransporter = getTransporter();

  if (!mailTransporter) {
    console.log(
      `[EmailService][SIMULATED] SMTP not configured. Would send to <${user.email}> | Subject: "[AutoCare] ${notification.title}" | Category: ${notification.category}`
    );
    return {
      status: 'simulated',
      timestamp,
      targetCount: 0,
      messageId: `sim-email-${Date.now()}`,
      note: 'SMTP credentials not configured; email delivery was simulated in development mode.',
    };
  }

  try {
    const info = await mailTransporter.sendMail({
      from: env.smtp.from,
      to: user.email,
      subject: `[AutoCare] ${notification.title}`,
      text: `${notification.title}\n\n${notification.message}`,
      html: buildEmailHtml({ user, notification }),
    });

    console.log(`[EmailService][DELIVERED] Sent to <${user.email}> | messageId=${info.messageId}`);
    return {
      status: 'delivered',
      timestamp,
      targetCount: 1,
      messageId: info.messageId || null,
      note: `Email delivered to ${user.email}.`,
    };
  } catch (err) {
    console.error(`[EmailService][FAILED] ${user.email}:`, err.message);
    return {
      status: 'failed',
      timestamp,
      targetCount: 0,
      messageId: null,
      note: `Email delivery failed: ${err.message}`,
    };
  }
}

module.exports = { sendEmailNotification };
