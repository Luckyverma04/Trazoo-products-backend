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

  const key = `${host}:${port}:${user}:${pass.length}`;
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

const formatBrevoError = (error) => ({
  status: error?.response?.status ?? null,
  statusText: error?.response?.statusText ?? null,
  code: error?.code ?? null,
  message: error?.message || "Unknown Brevo error",
  data: error?.response?.data ?? null,
});

const formatSmtpError = (error) => ({
  code: error?.code ?? null,
  responseCode: error?.responseCode ?? null,
  command: error?.command ?? null,
  message: error?.message || "Unknown SMTP error",
  response: error?.response ?? null,
});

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

const sendEmail = async ({
  to,
  subject,
  html,
  replyTo,
  context = "EMAIL",
  meta = {},
}) => {
  const recipients = toList(to);
  if (recipients.length === 0) {
    const err = new Error(
      `sendEmail [${context}]: no valid recipient (raw=${JSON.stringify(to ?? null)})`
    );
    console.error("❌ [Email] Missing/invalid recipient", {
      context,
      ...meta,
      rawTo: to ?? null,
    });
    throw err;
  }

  const senderEmail = getSenderEmail();
  if (!senderEmail || !EMAIL_FORMAT_RE.test(senderEmail)) {
    const err = new Error(
      `sendEmail [${context}]: no valid sender email configured (set EMAIL_FROM or EMAIL_USER)`
    );
    console.error("❌ [Email] Missing/invalid sender configuration", {
      context,
      ...meta,
      hasEmailFrom: Boolean(process.env.EMAIL_FROM),
      hasEmailUser: Boolean(process.env.EMAIL_USER),
      senderEmail: senderEmail || null,
    });
    throw err;
  }

  const brevoApiKey = (process.env.BREVO_API_KEY || "").trim();
  let brevoFailure = null;

  if (brevoApiKey) {
    try {
      const { status, data } = await sendViaBrevo({
        to: recipients,
        subject,
        html,
        replyTo,
        apiKey: brevoApiKey,
        senderEmail,
      });

      console.info("✅ [Email] Delivered via Brevo API", {
        context,
        ...meta,
        status,
        messageId: data?.messageId || null,
        sender: senderEmail,
        recipients,
        subject,
      });
      return { provider: "brevo", ...data };
    } catch (err) {
      brevoFailure = formatBrevoError(err);
      console.error("❌ [Email] Brevo API request failed, attempting SMTP fallback", {
        context,
        ...meta,
        sender: senderEmail,
        recipients,
        subject,
        brevoError: brevoFailure,
      });
    }
  } else {
    console.info("ℹ️ [Email] BREVO_API_KEY not configured, using SMTP directly", {
      context,
      ...meta,
      sender: senderEmail,
      recipients,
    });
  }

  try {
    const info = await sendViaSmtp({
      to: recipients,
      subject,
      html,
      replyTo,
      senderEmail,
    });

    console.info("✅ [Email] Delivered via SMTP", {
      context,
      ...meta,
      messageId: info?.messageId || null,
      accepted: info?.accepted || [],
      sender: senderEmail,
      recipients,
      subject,
    });
    return { provider: "smtp", ...info };
  } catch (err) {
    const smtpFailure = formatSmtpError(err);
    console.error("❌ [Email] SMTP fallback also failed — email NOT sent", {
      context,
      ...meta,
      sender: senderEmail,
      recipients,
      subject,
      brevoError: brevoFailure,
      smtpError: smtpFailure,
    });

    const combinedErr = new Error(
      brevoFailure
        ? `Email delivery failed via Brevo (${brevoFailure.status || brevoFailure.message}) and SMTP (${smtpFailure.message})`
        : `Email delivery failed via SMTP (${smtpFailure.message})`
    );
    combinedErr.brevoError = brevoFailure;
    combinedErr.smtpError = smtpFailure;
    throw combinedErr;
  }
};

export default sendEmail;
