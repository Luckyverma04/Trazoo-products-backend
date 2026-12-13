import { log } from "./logger.js";
import { setTimeout as delay } from "node:timers/promises";

import dotenv from "dotenv";
import path from "path";
import axios from "axios";
import nodemailer from "nodemailer";

// Ensure .env is loaded even if this module is imported directly in ESM scripts
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

// Render free instances block outbound SMTP ports (25/465/587), so Gmail SMTP
// silently times out in production. When BREVO_API_KEY is set we send over
// Brevo's HTTPS API instead; SMTP is kept as a fallback for local development.

const SENDER_NAME = "Trazoo Global LLP";
const EMAIL_FORMAT_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const getAdminEmail = () =>
  (process.env.ADMIN_EMAIL || process.env.EMAIL_USER || "").trim();

export const getSenderEmail = () =>
  (
    process.env.BREVO_SENDER_EMAIL ||
    process.env.EMAIL_FROM ||
    process.env.EMAIL_USER ||
    ""
  ).trim();

// Backwards-compatible export; prefer getAdminEmail() for dynamic runtime lookup
export const ADMIN_EMAIL = getAdminEmail();

const toList = (to) =>
  (Array.isArray(to) ? to : String(to || "").split(","))
    .map((e) => e.trim())
    .filter((e) => EMAIL_FORMAT_RE.test(e));

let cachedTransporterKey = "";
let cachedTransporter = null;

const getSmtpTransporter = () => {
  const host = (process.env.EMAIL_HOST || "smtp.gmail.com").trim();
  const port = Number(process.env.EMAIL_PORT) || 587;
  const user = (process.env.EMAIL_USER || "").trim();
  const pass = process.env.EMAIL_PASS || "";

  if (!user || !pass) {
    return null;
  }

  const key = `${host}:${port}:${user}:${pass}`;
  if (!cachedTransporter || cachedTransporterKey !== key) {
    cachedTransporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: port !== 465,
      auth: { user, pass },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 12000,
    });
    cachedTransporterKey = key;
  }

  return cachedTransporter;
};

async function retryTransient(send) {
  try {
    return await send();
  } catch (error) {
    const status = error.response?.status;
    const temporary = [429, 502, 503, 504].includes(status) ||
      (error.responseCode >= 400 && error.responseCode < 500) ||
      ["EAI_AGAIN", "ECONNREFUSED"].includes(error.code);
    if (!temporary) throw error;
    await delay(500);
    return send();
  }
}

const sendViaBrevo = async ({ to, subject, html, replyTo, apiKey, senderEmail }) => {
  const validReplyTo =
    replyTo && EMAIL_FORMAT_RE.test(String(replyTo).trim())
      ? String(replyTo).trim()
      : null;

  const payload = {
    sender: { name: SENDER_NAME, email: senderEmail },
    to: to.map((email) => ({ email })),
    subject,
    htmlContent: html,
    ...(validReplyTo ? { replyTo: { email: validReplyTo } } : {}),
  };

  const { status, data } = await axios.post(
    "https://api.brevo.com/v3/smtp/email",
    payload,
    {
      headers: {
        "api-key": apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      timeout: 15000,
    }
  );

  return { status, data };
};

const sendViaSmtp = async ({ to, subject, html, replyTo, senderEmail }) => {
  const transporter = getSmtpTransporter();
  if (!transporter) {
    throw new Error("SMTP credentials unavailable (EMAIL_USER or EMAIL_PASS missing)");
  }

  const validReplyTo =
    replyTo && EMAIL_FORMAT_RE.test(String(replyTo).trim())
      ? String(replyTo).trim()
      : undefined;

  return transporter.sendMail({
    from: `"${SENDER_NAME}" <${senderEmail || process.env.EMAIL_USER}>`,
    to: to.join(", "),
    subject,
    html,
    ...(validReplyTo ? { replyTo: validReplyTo } : {}),
  });
};

export function mailConfigured() {
  return EMAIL_FORMAT_RE.test(getSenderEmail()) && Boolean(process.env.BREVO_API_KEY?.trim() ||
    (process.env.EMAIL_USER?.trim() && process.env.EMAIL_PASS?.trim()));
}

export default async function sendEmail({ to, subject, html, replyTo, context = "EMAIL" }) {
  const recipients = toList(to);
  if (!recipients.length || !mailConfigured()) {
    log("warn", "email.unavailable", { context });
    throw new Error("Email delivery unavailable");
  }
  const message = { to: recipients, subject, html, replyTo, senderEmail: getSenderEmail() };
  const apiKey = process.env.BREVO_API_KEY?.trim();
  if (apiKey) {
    try {
      const { data } = await retryTransient(() => sendViaBrevo({ ...message, apiKey }));
      if (!data?.messageId) throw new Error("Email provider did not acknowledge the message");
      return { provider: "brevo", ...data };
    } catch (error) {
      log("warn", "email.brevo_failed", { context, status: error.response?.status });
      if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) throw error;
    }
  }
  try {
    const info = await retryTransient(() => sendViaSmtp(message));
    if (!info.accepted?.length) throw new Error("No accepted recipients");
    return { provider: "smtp", ...info };
  } catch (error) {
    log("error", "email.smtp_failed", { context, code: error.code });
    throw error;
  }
}
