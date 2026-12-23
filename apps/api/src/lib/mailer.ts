import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { siteConfig } from "@starter/shared/site";
import { env } from "../config/env";
import { logger } from "./logger";

const mailLog = logger.child({ module: "mailer" });

export type CodeMail = {
  to: string;
  code: string;
  purpose: "forget-password" | "change-email";
};

// Codes sent during an API test run; tests read them here instead of an inbox.
export const testOutbox: CodeMail[] = [];

// Package scripts run in apps/api. The folder is ignored by Git.
const devMailFile = resolve(process.cwd(), ".dev-mail/terakhir.txt");

function compose({ code, purpose }: CodeMail) {
  const reset = purpose === "forget-password";
  return {
    subject: reset
      ? `${code} kode reset kata sandi ${siteConfig.name}`
      : `${code} kode ganti email ${siteConfig.name}`,
    text: [
      reset
        ? `Pakai kode ini buat bikin kata sandi baru di ${siteConfig.name}:`
        : `Pakai kode ini buat memastikan email barumu di ${siteConfig.name}:`,
      "",
      code,
      "",
      "Kodenya berlaku 10 menit. Kalau bukan kamu yang minta, abaikan email ini.",
    ].join("\n"),
  };
}

// Never throws and never logs the code or the address: the caller does not wait
// for delivery, and a log line must not be enough to take over an account.
export async function sendCodeMail(mail: CodeMail) {
  try {
    if (env.isTest) {
      testOutbox.push(mail);
      return;
    }
    const { subject, text } = compose(mail);
    if (env.RESEND_API_KEY && env.MAIL_FROM) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          authorization: `Bearer ${env.RESEND_API_KEY}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          from: env.MAIL_FROM,
          to: [mail.to],
          subject,
          text,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok)
        throw new Error(`Resend answered with status ${response.status}`);
      mailLog.info({ purpose: mail.purpose }, "Email sent");
      return;
    }
    if (env.isProduction)
      throw new Error("Set RESEND_API_KEY and MAIL_FROM to send email");
    await mkdir(dirname(devMailFile), { recursive: true });
    await writeFile(
      devMailFile,
      `Kepada: ${mail.to}\nPerihal: ${subject}\n\n${text}\n`,
      { mode: 0o600 },
    );
    mailLog.info(
      { purpose: mail.purpose },
      "No email provider set: message saved to apps/api/.dev-mail/terakhir.txt",
    );
  } catch (err) {
    mailLog.error({ err, purpose: mail.purpose }, "Email not sent");
  }
}
