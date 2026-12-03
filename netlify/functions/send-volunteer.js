/* global process */
// netlify/functions/send-volunteer.js
// Env vars (Netlify → Site configuration → Environment variables):
//   RESEND_API_KEY - your Resend API key (re_...)
//   MAIL_TO        - sowingseedsalliance@gmail.com
//   MAIL_FROM      - noreply@sowingseedsalliance.org (any address on the Resend-verified domain)

const esc = (v = "") =>
  String(v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br>");

export const handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  let d;
  try {
    d = JSON.parse(event.body || "{}");
  } catch {
    return { statusCode: 400, body: "Invalid JSON" };
  }

  if (!d.fullName || !d.email || !d.agreement) {
    return { statusCode: 400, body: "Missing required fields" };
  }

  const rows = [
    ["Full Name", d.fullName],
    ["Address", d.address],
    ["City", d.city],
    ["Country", d.country],
    ["Occupation", d.occupation],
    ["Education", d.education],
    ["Email", d.email],
    ["Phone", d.phone],
    ["Objective", d.objective],
    ["Motivation", d.motivation],
    ["Social Media", d.socialMedia],
  ];

  const htmlContent = `
    <h2>New Volunteer Application</h2>
    <table cellpadding="6" style="border-collapse:collapse">
      ${rows
        .map(
          ([k, v]) =>
            `<tr><td><strong>${k}</strong></td><td>${esc(v) || "-"}</td></tr>`
        )
        .join("")}
    </table>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `SoSA Website <${process.env.MAIL_FROM || "noreply@sowingseedsalliance.org"}>`,
      to: [process.env.MAIL_TO || "sowingseedsalliance@gmail.com"],
      reply_to: d.email,
      subject: `Volunteer application: ${d.fullName}`,
      html: htmlContent,
    }),
  });

  if (!res.ok) {
    console.error("Resend error:", res.status, await res.text());
    return { statusCode: 502, body: "Failed to send email" };
  }

  return { statusCode: 200, body: JSON.stringify({ ok: true }) };
};