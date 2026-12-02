import "server-only";
import { parseFrom } from "./from";

/**
 * Transactional email through ZeptoMail (Zoho). Until the domain and its
 * token exist (ZEPTOMAIL_TOKEN, MAIL_FROM), emails are written to the server
 * log instead, so every flow can be exercised end to end.
 *
 * Never throws: a failed email must not fail a payment or a reply.
 */
export type Mail = {
  to: { email: string; name?: string | null };
  subject: string;
  html: string;
  text: string;
};

export type SendResult = { sent: boolean; logged?: boolean; error?: string };

const ENDPOINT = "https://api.zeptomail.com/v1.1/email";

export function mailConfigured(): boolean {
  return Boolean(process.env.ZEPTOMAIL_TOKEN?.trim() && process.env.MAIL_FROM?.trim());
}

export async function sendMail(mail: Mail): Promise<SendResult> {
  const token = process.env.ZEPTOMAIL_TOKEN?.trim();
  const from = process.env.MAIL_FROM?.trim();
  if (!token || !from) {
    console.info(
      `[mail not configured] to=${mail.to.email} subject="${mail.subject}"\n${mail.text}`,
    );
    return { sent: false, logged: true };
  }
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        // ZeptoMail shows the token with this prefix; accept it either way
        Authorization: token.startsWith("Zoho-enczapikey") ? token : `Zoho-enczapikey ${token}`,
      },
      body: JSON.stringify({
        from: parseFrom(from),
        to: [{ email_address: { address: mail.to.email, name: mail.to.name ?? "" } }],
        subject: mail.subject,
        htmlbody: mail.html,
        textbody: mail.text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300);
      console.error(`ZeptoMail ${res.status}: ${detail}`);
      return { sent: false, error: `zeptomail_${res.status}` };
    }
    return { sent: true };
  } catch (e) {
    console.error("ZeptoMail request failed:", e instanceof Error ? e.message : e);
    return { sent: false, error: "network" };
  }
}
