import { fmtMoney } from '../utils/formatters.js';

function baseEmailLayout({ accent, tag, heading, bodyHtml, ctaLabel, ctaUrl }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${tag} — KUUNGA</title>
</head>
<body style="margin:0;padding:24px;background:#F0EEDF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1C1C1A;">
  <div style="max-width:540px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(28,28,26,0.08);">
    <div style="display:flex;align-items:center;justify-content:space-between;background:${accent};color:#F0EEDF;padding:20px 28px;">
      <span style="font-size:18px;font-weight:800;letter-spacing:0.16em;">KUUNGA</span>
      <span style="font-size:11px;font-weight:600;opacity:0.9;">${tag}</span>
    </div>
    <div style="padding:28px;">
      <h1 style="margin:0 0 12px;font-size:22px;line-height:1.25;letter-spacing:-0.02em;color:#1C1C1A;">${heading}</h1>
      <div style="font-size:14px;line-height:1.65;color:#3F3F3A;">
        ${bodyHtml}
      </div>
      ${
        ctaLabel
          ? `<div style="margin-top:22px;">
               <a href="${ctaUrl || '#'}" style="display:inline-block;background:${accent};color:#F0EEDF;text-decoration:none;font-size:13px;font-weight:700;padding:12px 22px;border-radius:10px;">${ctaLabel}</a>
             </div>`
          : ''
      }
      <div style="margin-top:28px;padding-top:16px;border-top:1px solid rgba(28,28,26,0.08);font-size:11px;color:#71716A;">
        Tickets are always safely available in My Tickets using your phone number or ticket code. Support: support@kuunga.live
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function renderOrderConfirmationEmail({ order, event, tickets, qrDataUrls = [], clientUrl }) {
  const ticketCards = tickets
    .map((t, idx) => {
      const qr = qrDataUrls[idx] || '';
      return `<div style="margin:12px 0;padding:14px;border:1px solid rgba(28,28,26,0.1);border-radius:12px;background:#FAFAF7;display:flex;align-items:center;justify-content:space-between;gap:12px;">
        <div style="font-size:12px;line-height:1.5;">
          <div style="font-weight:700;color:#1C1C1A;">${event.title}</div>
          <div style="color:#52524D;">${t.categoryName} · ${event.date} · ${event.time} ${event.timezone || 'EET'}</div>
          <div style="color:#52524D;">${event.venue}, ${event.city}</div>
          <div style="margin-top:4px;font-family:monospace;font-weight:700;color:#16326F;font-size:13px;">${t.ticketCode}</div>
        </div>
        ${qr ? `<img src="${qr}" width="84" height="84" alt="QR ${t.ticketCode}" style="border-radius:8px;border:1px solid rgba(28,28,26,0.1);background:#F0EEDF;" />` : ''}
      </div>`;
    })
    .join('');

  return {
    subject: `Order confirmed — #${order.orderRef} (${event.title})`,
    html: baseEmailLayout({
      accent: '#15803D',
      tag: 'Order Confirmation',
      heading: `Thanks for your order, ${order.customerName}.`,
      bodyHtml: `<p style="margin:0 0 12px;">We’ve confirmed your purchase of <strong>${order.ticketSummary}</strong> for <strong>${event.title}</strong>. Your total paid was <strong>${fmtMoney(order.total)}</strong>.</p>
        <p style="margin:0 0 12px;font-size:12px;color:#52524D;">Order reference: <strong style="font-family:monospace;color:#1C1C1A;">#${order.orderRef}</strong></p>
        ${ticketCards}
        <p style="margin:12px 0 0;font-size:12px;">Present your single-use QR code or printed ticket code when doors open at ${event.doorsTime || '19:00'} ${event.timezone || 'EET'}.</p>`,
      ctaLabel: 'View Digital Tickets',
      ctaUrl: `${clientUrl}/my-tickets`,
    }),
  };
}

export function renderPaymentFailureEmail({ order, event, reason, clientUrl }) {
  return {
    subject: `Action needed: Payment not completed — #${order.orderRef}`,
    html: baseEmailLayout({
      accent: '#B91C1C',
      tag: 'Payment Failure',
      heading: 'We couldn’t confirm your payment.',
      bodyHtml: `<p style="margin:0 0 12px;">Hi ${order.customerName}, your payment for <strong>${event.title}</strong> (Order <strong style="font-family:monospace;">#${order.orderRef}</strong>) could not be confirmed.</p>
        <p style="margin:0 0 12px;">No charge was taken and any reserved inventory has been released. Reason: <em>${reason || 'Authorization declined'}</em>.</p>
        <p style="margin:0;">You can return to the event page to try again with a different payment method.</p>`,
      ctaLabel: 'Retry Payment',
      ctaUrl: `${clientUrl}/events`,
    }),
  };
}

export function renderRefundConfirmationEmail({ refund, order, event, clientUrl }) {
  return {
    subject: `Refund processed — #${refund.refundRef}`,
    html: baseEmailLayout({
      accent: '#1C1C1A',
      tag: 'Refund Confirmation',
      heading: 'Your refund is on the way.',
      bodyHtml: `<p style="margin:0 0 12px;">Hi ${refund.customerName}, we’ve processed a refund of <strong>${fmtMoney(refund.amount)}</strong> for <strong>${event.title}</strong>.</p>
        <p style="margin:0 0 8px;font-size:12px;">Order Ref: <strong style="font-family:monospace;">#${order.orderRef}</strong></p>
        <p style="margin:0 0 8px;font-size:12px;">Refund Ref: <strong style="font-family:monospace;">#${refund.refundRef}</strong></p>
        <p style="margin:0 0 12px;font-size:12px;">Revoked Ticket: <strong style="font-family:monospace;">${refund.ticketCode}</strong></p>
        <p style="margin:0;">The associated QR code has been permanently invalidated for entry.</p>`,
      ctaLabel: 'View Refund Details',
      ctaUrl: `${clientUrl}/my-tickets`,
    }),
  };
}

export function renderEventUpdateEmail({ event, title, message, recipientName, clientUrl }) {
  return {
    subject: `Event update: ${title} — ${event.title}`,
    html: baseEmailLayout({
      accent: '#FE4A2A',
      tag: 'Event Update',
      heading: title,
      bodyHtml: `<p style="margin:0 0 12px;">Hi ${recipientName || 'Guest'},</p>
        <p style="margin:0 0 12px;">${message}</p>
        <div style="padding:12px;border-radius:10px;background:#FAFAF7;border:1px solid rgba(28,28,26,0.08);font-size:12px;">
          <div><strong>${event.title}</strong></div>
          <div>${event.date} · Doors ${event.doorsTime} · Show ${event.time} ${event.timezone || 'EET'}</div>
          <div>${event.venue}, ${event.city}</div>
        </div>`,
      ctaLabel: 'See Updated Schedule',
      ctaUrl: `${clientUrl}/my-tickets`,
    }),
  };
}

export function renderOtpEmail({ code, ttlMinutes }) {
  return {
    subject: `Your KUUNGA verification code: ${code}`,
    html: baseEmailLayout({
      accent: '#16326F',
      tag: 'Verification Code',
      heading: 'Verify your identity',
      bodyHtml: `<p style="margin:0 0 14px;">Use the 6-digit code below to unlock your KUUNGA tickets. This code expires in ${ttlMinutes} minutes.</p>
        <div style="font-family:monospace;font-size:28px;font-weight:800;letter-spacing:0.22em;text-align:center;background:#FAFAF7;border:1px solid rgba(28,28,26,0.12);border-radius:12px;padding:16px;color:#16326F;">${code}</div>`,
      ctaLabel: '',
      ctaUrl: '',
    }),
  };
}
