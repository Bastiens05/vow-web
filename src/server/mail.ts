import { CONTACT_EMAIL } from "@/lib/contact";
import { parseEmailFrom } from "@/lib/domain/email-from";
import { renderEmail, type EmailContent } from "@/lib/domain/email-template";
import { siteUrl } from "@/lib/env";

export type OutboundMail = EmailContent & {
  to: string;
  subject: string;
};

export function emailChannelEnabled(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && parseEmailFrom(process.env.EMAIL_FROM));
}

export type EmailSendResult = { ok: boolean; id: string | null };

export async function sendEmail(message: OutboundMail): Promise<boolean> {
  return (await sendEmailResult(message)).ok;
}

export async function sendEmailResult(message: OutboundMail): Promise<EmailSendResult> {
  const key = process.env.RESEND_API_KEY;
  const from = parseEmailFrom(process.env.EMAIL_FROM);
  if (!key || !from) return { ok: false, id: null };
  const fromHeader = `Ringlink <${from.email}>`;
  if (process.env.VERCEL_ENV === "preview") return { ok: false, id: null };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(message.to)) return { ok: false, id: null };
  const buttonUrl = absoluteUrl(message.buttonUrl);
  const rendered = renderEmail({ ...message, buttonUrl });
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromHeader,
        to: [message.to],
        subject: message.subject,
        html: rendered.html,
        text: rendered.text,
        reply_to: CONTACT_EMAIL,
        headers: message.unsubscribeUrl
          ? { "List-Unsubscribe": `<${message.unsubscribeUrl}>` }
          : undefined,
      }),
    });
    if (!response.ok) {
      await logResendFailure(response);
      return { ok: false, id: null };
    }
    const payload = (await response.json().catch(() => null)) as { id?: unknown } | null;
    const id = typeof payload?.id === "string" && payload.id.trim() ? payload.id.trim() : null;
    return { ok: Boolean(id), id };
  } catch (error) {
    console.error("[mail] Resend indisponible", { name: errorName(error) });
    return { ok: false, id: null };
  }
}

function absoluteUrl(value: string): string {
  if (value.startsWith("https://") || value.startsWith("http://")) return value;
  return `${siteUrl()}${value.startsWith("/") ? value : `/${value}`}`;
}

// Product mail for handoff, rain and weather. Silent unless both variables are set.
export async function sendProductEmail(message: { to: string; subject: string; text: string; html?: string }): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = parseEmailFrom(process.env.EMAIL_FROM);
  if (!key || !from) return false;
  const fromHeader = `Ringlink <${from.email}>`;
  if (process.env.VERCEL_ENV === "preview") return false;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(message.to)) return false;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: fromHeader,
        to: [message.to],
        subject: message.subject,
        reply_to: CONTACT_EMAIL,
        text: message.text,
        html:
          message.html ??
          `<div style="font-family:Helvetica,Arial,sans-serif;color:#1c1c1c"><p style="letter-spacing:.28em;font-weight:700">RINGLINK</p><p>${message.text}</p></div>`,
      }),
    });
    if (!response.ok) {
      await logResendFailure(response);
      return false;
    }
    return true;
  } catch (error) {
    console.error("[mail] Resend indisponible", { name: errorName(error) });
    return false;
  }
}

async function logResendFailure(response: Response) {
  const payload = (await response.json().catch(() => null)) as { name?: unknown } | null;
  const name = typeof payload?.name === "string" && payload.name.trim() ? payload.name.trim() : "unknown";
  console.error("[mail] Resend a refusé l'envoi", { status: response.status, name });
}

function errorName(error: unknown): string {
  return error instanceof Error && error.name ? error.name : "unknown";
}
