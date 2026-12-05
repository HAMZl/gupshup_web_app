import "server-only";
import { appendFile } from "node:fs/promises";
import { logger } from "./logger";

type Mail = { to: string; subject: string; text: string };

/** Sends with Resend when RESEND_API_KEY is set; otherwise logs the email (development). */
export async function sendMail(mail: Mail) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    logger.info("email_dev", { to: mail.to, subject: mail.subject, text: mail.text });
    // End-to-end tests read emails (reset/verification links) from this file.
    if (process.env.MAIL_OUTBOX) await appendFile(process.env.MAIL_OUTBOX, JSON.stringify(mail) + "\n");
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "GupShup <noreply@example.com>",
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
    }),
  });
  if (!res.ok) logger.error("email_failed", { status: res.status, subject: mail.subject });
}

export function appUrl(path: string) {
  return new URL(path, process.env.APP_URL ?? "http://localhost:3000").toString();
}
