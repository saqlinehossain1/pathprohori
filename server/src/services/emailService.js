import dotenv from 'dotenv';
import { describeRide, formatDhakaTime, getAlarmWords, isForced, mapLink } from './alarmWords.js';

dotenv.config();

/** Names and places are typed by people. In the email they are only ever text. */
const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (sign) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[sign]);

const getEmailProviderConfig = () => {
  dotenv.config();
  return {
    apiKey: (process.env.RESEND_API_KEY || '').trim(),
    from: (process.env.RESEND_FROM || '').trim(),
  };
};

export const verifyEmailProviderConfiguration = () => {
  const { apiKey, from } = getEmailProviderConfig();
  if (!apiKey || !from) {
    return {
      ok: false,
      error: 'Resend configuration (RESEND_API_KEY / RESEND_FROM) is missing.',
    };
  }
  return { ok: true, provider: 'Resend' };
};

const INK = '#0f1730';
const MUTED = '#4c5878';
const RED = '#c4122f';
const BLUE = '#1d4ed8';
const button = (href, bn, en, colour) =>
  `<a href="${escapeHtml(href)}" style="display:block;margin:0 0 12px;padding:14px 16px;border-radius:16px;background:${colour};color:#ffffff;text-align:center;text-decoration:none;font-size:18px;font-weight:700;">${escapeHtml(bn)}<br><span style="font-size:15px;font-weight:400;">${escapeHtml(en)}</span></a>`;

/** The email as { subject, text, html }. It must read well without pictures and on a small phone. */
export const buildEmergencyEmail = ({ commuter, location = {}, trip, trackingUrl, alertType, activationTime }) => {
  const words = getAlarmWords(alertType, commuter?.name);
  const phone = isForced(alertType) ? '' : commuter?.phone;
  const live = trackingUrl || `${process.env.CLIENT_URL || 'http://localhost:5173'}/notifications`;
  const map = mapLink(location);
  const rows = [
    ['কোথায় / Where', location.address],
    ['কখন / When', formatDhakaTime(activationTime)],
    ['গাড়ি / Vehicle', describeRide(trip)],
    ['ফোন / Phone', phone],
  ].filter(([, value]) => value);
  const say = (language) => [words.happened?.[language], words.todo[language]].filter(Boolean).join(' ');
  const last = { bn: 'সাড়া না পেলে বা বিপদ মনে হলে 999-এ কল করুন।', en: 'No answer, or it looks dangerous? Call 999.' };

  const text = [
    `${words.title.bn}! ${say('bn')}`,
    `${words.title.en}. ${say('en')}`,
    '',
    ...rows.map(([name, value]) => `${name}: ${value}`),
    '',
    `লাইভ ম্যাপ / Live map: ${live}`,
    ...(map ? [`Google Maps: ${map}`] : []),
    '',
    last.bn,
    last.en,
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:16px;background:#edf2fc;color:${INK};font-family:'Noto Sans Bengali',-apple-system,'Segoe UI',Roboto,Arial,sans-serif;font-size:16px;line-height:1.5;">
<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="width:100%;max-width:480px;margin:0 auto;border-collapse:separate;background:#ffffff;border-radius:24px;overflow:hidden;">
<tr><td style="padding:24px 20px;background:${RED};color:#ffffff;">
<h1 style="margin:0;font-size:28px;line-height:1.3;">${escapeHtml(words.title.bn)}</h1>
<p style="margin:4px 0 0;font-size:18px;">${escapeHtml(words.title.en)}</p>
</td></tr>
<tr><td style="padding:20px;">
<p style="margin:0;font-size:18px;font-weight:700;">${escapeHtml(say('bn'))}</p>
<p style="margin:4px 0 20px;color:${MUTED};">${escapeHtml(say('en'))}</p>
${phone ? button(`tel:${String(phone).replace(/[^+\d]/g, '')}`, `${phone} নম্বরে কল করুন`, `Call ${commuter?.name || ''}`, BLUE) : button('tel:999', '999-এ কল করুন', 'Call 999', RED)}
${button(live, 'লাইভ ম্যাপ খুলুন', 'Open the live map', phone ? INK : BLUE)}
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:8px 0;border-collapse:collapse;">
${rows.map(([name, value]) => `<tr><td style="padding:10px 0;border-top:1px solid #d4ddf0;"><span style="font-size:14px;color:${MUTED};">${escapeHtml(name)}</span><br><b>${escapeHtml(value)}</b></td></tr>`).join('\n')}
</table>
${map ? `<p style="margin:8px 0;"><a href="${escapeHtml(map)}" style="color:${BLUE};">Google Maps</a></p>` : ''}
<p style="margin:16px 0 0;font-weight:700;">${last.bn}</p>
<p style="margin:0;color:${MUTED};">${last.en}</p>
</td></tr></table>
<p style="max-width:480px;margin:16px auto;text-align:center;font-size:14px;color:${MUTED};">Path Prohori</p>
</body></html>`;

  return { subject: `${words.title.bn}, ${words.todo.bn.replace(/।$/, '')} / ${words.title.en}`, text, html };
};

/** One email to all of `toEmail`. Resolves to true only when the mail service accepted it. */
export const sendEmergencyEmail = async ({ toEmail, ...alarm }) => {
  try {
    const addresses = [toEmail].flat().filter((address) => typeof address === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.trim()));
    const validEmails = [...new Set(addresses)];
    if (validEmails.length === 0) return false;
    const { subject, text, html } = buildEmergencyEmail(alarm);

    // Through Resend's HTTPS API, which works on Render's free tier.
    const { apiKey, from } = getEmailProviderConfig();
    if (!apiKey || !from) {
      console.error('❌ [Emergency Email] RESEND_API_KEY and RESEND_FROM must be configured.');
      return false;
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: validEmails,
        // A line break in a name must not end the subject.
        subject: subject.replace(/\s+/g, ' '),
        text,
        html,
      }),
      signal: AbortSignal.timeout(15000),
    });

    const responseBody = await response.text();
    if (!response.ok) {
      throw new Error(`Resend API request failed (${response.status}): ${responseBody}`);
    }

    let result;
    try {
      result = JSON.parse(responseBody);
    } catch {
      throw new Error('Resend API returned an invalid success response.');
    }
    if (typeof result.id !== 'string' || !result.id) {
      throw new Error('Resend API success response did not include a message ID.');
    }

    console.log(`[Email] Sent: ${result.id}, to ${validEmails.length}`);
    return true;
  } catch (error) {
    console.error('❌ [Resend sendEmergencyEmail Error]:', error.code || '', error.message);
    return false;
  }
};

export default {
  sendEmergencyEmail,
  verifyEmailProviderConfiguration,
};
