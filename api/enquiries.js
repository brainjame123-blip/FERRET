import { neon } from "@neondatabase/serverless";
import nodemailer from "nodemailer";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ error: "Please submit a valid enquiry." });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const website = typeof body.website === "string" ? body.website.trim() : "";

  if (website) {
    return res.status(400).json({ error: "Please submit a valid enquiry." });
  }
  if (!name || name.length > 120 || !emailPattern.test(email) || email.length > 254 || !message || message.length > 5000) {
    return res.status(400).json({ error: "Enter a valid name, email address, and message." });
  }

  const databaseUrl = process.env.DATABASE_URL;
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = Number(process.env.SMTP_PORT);
  const smtpSecure = process.env.SMTP_SECURE === "true";
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const fromEmail = process.env.ENQUIRY_FROM_EMAIL;
  const toEmail = process.env.ENQUIRY_TO_EMAIL || "Info@ferrethavens.com";

  if (
    !databaseUrl ||
    !smtpHost ||
    !Number.isInteger(smtpPort) ||
    smtpPort < 1 ||
    smtpPort > 65535 ||
    !smtpUser ||
    !smtpPass ||
    !fromEmail
  ) {
    console.error("Enquiry service configuration is incomplete.");
    return res.status(500).json({ error: "The enquiry service is not configured. Please try again later." });
  }

  let enquiryId;
  try {
    const sql = neon(databaseUrl);
    const rows = await sql`
      INSERT INTO enquiries (name, email, message)
      VALUES (${name}, ${email}, ${message})
      RETURNING id
    `;
    enquiryId = rows[0].id;
  } catch (error) {
    console.error("Failed to save website enquiry.", error);
    return res.status(500).json({ error: "We could not save your enquiry. Please try again later." });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      requireTLS: !smtpSecure,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: fromEmail,
      to: [toEmail],
      replyTo: email,
      subject: "New website enquiry",
      text: `New website enquiry\n\nName: ${name}\nEmail: ${email}\n\n${message}`,
    });
  } catch (error) {
    console.error(`Failed to email website enquiry ${enquiryId}: ${error.message}`);
    return res.status(502).json({
      error: "Your enquiry was saved, but the email notification could not be sent. Please email Info@ferrethavens.com.",
    });
  }

  return res.status(201).json({ message: "Your enquiry has been sent." });
}
