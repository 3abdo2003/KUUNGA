import nodemailer from 'nodemailer';
import QRCode from 'qrcode';
import { env } from '../config/env.js';
import { EmailLog } from '../models/EmailLog.js';
import {
  renderEventUpdateEmail,
  renderOrderConfirmationEmail,
  renderOtpEmail,
  renderPaymentFailureEmail,
  renderRefundConfirmationEmail,
} from '../templates/emailTemplates.js';

let transporter = null;

function getTransporter() {
  if (!env.smtpHost || !env.smtpUser || !env.smtpPass) {
    return null;
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });
  }
  return transporter;
}

async function deliverEmail({ to, subject, html, templateType, relatedOrderRef = '', relatedEventId = null }) {
  const mailer = getTransporter();
  if (!mailer) {
    console.log(`[EMAIL-LOG] (${templateType}) -> ${to} | Subject: ${subject}`);
    return EmailLog.create({
      to,
      subject,
      templateType,
      relatedOrderRef,
      relatedEventId,
      status: 'Logged (No SMTP)',
      htmlPreview: html,
    });
  }

  try {
    await mailer.sendMail({
      from: env.emailFrom,
      to,
      subject,
      html,
    });
    return EmailLog.create({
      to,
      subject,
      templateType,
      relatedOrderRef,
      relatedEventId,
      status: 'Sent',
      htmlPreview: html,
    });
  } catch (err) {
    console.error(`[EMAIL-FAIL] (${templateType}) -> ${to}:`, err.message);
    return EmailLog.create({
      to,
      subject,
      templateType,
      relatedOrderRef,
      relatedEventId,
      status: 'Failed',
      errorMessage: err.message,
      htmlPreview: html,
    });
  }
}

export async function sendOrderConfirmationEmail({ order, event, tickets }) {
  try {
    const qrDataUrls = await Promise.all(
      tickets.map((t) =>
        QRCode.toDataURL(t.qrToken, {
          width: 240,
          margin: 1,
          color: { dark: '#1C1C1A', light: '#F0EEDF' },
        })
      )
    );
    const { subject, html } = renderOrderConfirmationEmail({
      order,
      event,
      tickets,
      qrDataUrls,
      clientUrl: env.clientUrl,
    });
    const log = await deliverEmail({
      to: order.customerEmail,
      subject,
      html,
      templateType: 'order_confirmation',
      relatedOrderRef: order.orderRef,
      relatedEventId: event._id,
    });
    return { delivered: log.status !== 'Failed', log };
  } catch (err) {
    console.error('[EMAIL] Order confirmation error:', err.message);
    return { delivered: false, error: err.message };
  }
}

export async function sendPaymentFailureEmail({ order, event, reason }) {
  try {
    const { subject, html } = renderPaymentFailureEmail({
      order,
      event,
      reason,
      clientUrl: env.clientUrl,
    });
    return deliverEmail({
      to: order.customerEmail,
      subject,
      html,
      templateType: 'payment_failure',
      relatedOrderRef: order.orderRef,
      relatedEventId: event._id,
    });
  } catch (err) {
    console.error('[EMAIL] Payment failure email error:', err.message);
    return null;
  }
}

export async function sendRefundConfirmationEmail({ refund, order, event }) {
  try {
    const { subject, html } = renderRefundConfirmationEmail({
      refund,
      order,
      event,
      clientUrl: env.clientUrl,
    });
    return deliverEmail({
      to: refund.customerEmail,
      subject,
      html,
      templateType: 'refund_confirmation',
      relatedOrderRef: order.orderRef,
      relatedEventId: event._id,
    });
  } catch (err) {
    console.error('[EMAIL] Refund email error:', err.message);
    return null;
  }
}

export async function sendEventUpdateEmail({ to, recipientName, event, title, message }) {
  const { subject, html } = renderEventUpdateEmail({
    event,
    title,
    message,
    recipientName,
    clientUrl: env.clientUrl,
  });
  return deliverEmail({
    to,
    subject,
    html,
    templateType: 'event_update',
    relatedEventId: event._id,
  });
}

export async function sendOtpEmail({ to, code }) {
  const { subject, html } = renderOtpEmail({
    code,
    ttlMinutes: env.otpTtlMinutes,
  });
  return deliverEmail({
    to,
    subject,
    html,
    templateType: 'otp',
  });
}
