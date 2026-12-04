/**
 * The emails VOWS sends, as HTML (table layout and inline styles, which every
 * mail app understands) plus a plain-text copy. Everything a couple or guest
 * typed is escaped.
 */
import type { Mail } from "./send";

export const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

type Block = { heading: string; paragraphs: string[]; button?: { label: string; href: string } };

/** the shared frame: wordmark, a card, a footer */
function layout({ heading, paragraphs, button }: Block, preheader: string): string {
  const body = paragraphs
    .map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#3d2a2e">${p}</p>`)
    .join("");
  const cta = button
    ? `<p style="margin:22px 0 6px"><a href="${esc(button.href)}" style="display:inline-block;background:#a3263e;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 22px;border-radius:999px">${esc(button.label)}</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#f7f3ee;font-family:Helvetica,Arial,sans-serif">
<span style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f3ee;padding:32px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 8px 18px;font-family:Georgia,serif;font-size:24px;letter-spacing:6px;color:#241016">VOWS<span style="color:#a3263e">.</span></td></tr>
<tr><td style="background:#ffffff;border-radius:18px;padding:30px 28px">
<h1 style="margin:0 0 16px;font-family:Georgia,serif;font-weight:400;font-size:26px;line-height:1.25;color:#241016">${heading}</h1>
${body}${cta}
</td></tr>
<tr><td style="padding:18px 8px;font-size:12px;line-height:1.6;color:#8a7a74">VOWS · Digital wedding invitations. You are receiving this because of your VOWS account.</td></tr>
</table></td></tr></table></body></html>`;
}

const strip = (html: string) =>
  html
    .replace(/<br\s*\/?>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

function mail(to: Mail["to"], subject: string, block: Block, preheader = subject): Mail {
  const text = [
    strip(block.heading),
    "",
    ...block.paragraphs.map(strip),
    ...(block.button ? ["", `${block.button.label}: ${block.button.href}`] : []),
  ].join("\n");
  return { to, subject, html: layout(block, preheader), text };
}

export function welcomeEmail(p: { to: Mail["to"]; name?: string | null; dashboardUrl: string }) {
  const hi = p.name ? `Welcome, ${esc(p.name.split(" ")[0]!)}` : "Welcome to VOWS";
  return mail(p.to, "Welcome to VOWS", {
    heading: hi,
    paragraphs: [
      "Your invitation is saved as a private draft. Add your names, ceremonies, story and photographs whenever you like, with a live preview as you go.",
      "You only pay when you go live.",
    ],
    button: { label: "Continue your invitation", href: p.dashboardUrl },
  });
}

export function draftReminderEmail(p: { to: Mail["to"]; names: string; dashboardUrl: string }) {
  return mail(p.to, "Your invitation is waiting", {
    heading: "Your invitation is waiting",
    paragraphs: [
      `${esc(p.names)}, your invitation is still a draft. Pick up where you left off: everything you added is saved.`,
    ],
    button: { label: "Continue your invitation", href: p.dashboardUrl },
  });
}

export function receiptEmail(p: {
  to: Mail["to"];
  names: string;
  packageName: string;
  amount: string;
  reference: string | null;
  paidAt: string;
  invitationUrl: string;
  dashboardUrl: string;
  live: boolean;
}) {
  return mail(p.to, p.live ? "Your invitation is live" : "Payment received", {
    heading: p.live ? "Your invitation is live" : "Payment received",
    paragraphs: [
      p.live
        ? `${esc(p.names)}, your invitation is now online at <a href="${esc(p.invitationUrl)}" style="color:#a3263e">${esc(p.invitationUrl.replace(/^https?:\/\//, ""))}</a>. Share it on WhatsApp, or print the QR code from your dashboard.`
        : `${esc(p.names)}, thank you. Your payment is confirmed.`,
      `<strong>Receipt</strong><br>${esc(p.packageName)} package · ${esc(p.amount)}<br>Paid ${esc(p.paidAt)}${p.reference ? `<br>Reference ${esc(p.reference)}` : ""}`,
    ],
    button: { label: "Open your dashboard", href: p.dashboardUrl },
  });
}

export function replyEmail(p: {
  to: Mail["to"];
  guest: string;
  coming: boolean;
  seats: number;
  note: string | null;
  repliesUrl: string;
}) {
  const what = p.coming ? `is coming${p.seats > 1 ? ` (${p.seats} seats)` : ""}` : "can’t make it";
  return mail(p.to, `${p.guest} ${p.coming ? "is coming" : "replied"}`, {
    heading: `${esc(p.guest)} ${esc(what)}`,
    paragraphs: [
      ...(p.note ? [`“${esc(p.note)}”`] : []),
      "You can see every reply, and your running totals, in your dashboard.",
    ],
    button: { label: "See your replies", href: p.repliesUrl },
  });
}

export function deadlineReminderEmail(p: {
  to: Mail["to"];
  deadline: string;
  replies: number;
  repliesUrl: string;
}) {
  return mail(p.to, "Replies close soon", {
    heading: "Replies close soon",
    paragraphs: [
      `Your RSVP deadline is ${esc(p.deadline)}. ${p.replies} ${p.replies === 1 ? "guest has" : "guests have"} replied so far.`,
      "If someone hasn’t replied yet, a friendly WhatsApp message usually does the trick.",
    ],
    button: { label: "See your replies", href: p.repliesUrl },
  });
}

export function archiveSoonEmail(p: {
  to: Mail["to"];
  names: string;
  date: string;
  dashboardUrl: string;
}) {
  return mail(p.to, "Your invitation goes offline soon", {
    heading: "Your invitation goes offline soon",
    paragraphs: [
      `${esc(p.names)}, congratulations again. Your invitation will be archived on ${esc(p.date)}, 10 days after your wedding. Guests will then see a short “This celebration has passed” page.`,
      "You keep your dashboard, replies and guest list. If your date has moved, update it and publish: the archive date moves with it.",
    ],
    button: { label: "Open your dashboard", href: p.dashboardUrl },
  });
}
