import { Resend } from "resend";
const RESEND_API_KEY = process.env.RESEND_API_KEY?.trim() ?? "";
const HOST_EMAIL_OVERRIDE = process.env.HOST_EMAIL?.trim() ?? "";
const FROM_EMAIL =
  process.env.RESEND_FROM_EMAIL?.trim() || "onboarding@resend.dev";

const resend = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

let hasWarnedMissingApiKey = false;
let hasWarnedMissingHostEmail = false;

function getResendClient() {
  if (!resend) {
    if (!hasWarnedMissingApiKey) {
      console.warn(
        "RESEND_API_KEY is not set. Skipping transactional email delivery."
      );
      hasWarnedMissingApiKey = true;
    }

    return null;
  }

  return resend;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatDateTimeUtc(value) {
  const date = value instanceof Date ? value : new Date(value);

  return `${new Intl.DateTimeFormat("en-US", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(date)} UTC`;
}

function getDurationMinutes(booking, eventType) {
  if (Number.isInteger(eventType?.duration) && eventType.duration > 0) {
    return eventType.duration;
  }

  const startTime = booking?.startTime instanceof Date
    ? booking.startTime
    : new Date(booking?.startTime);
  const endTime = booking?.endTime instanceof Date
    ? booking.endTime
    : new Date(booking?.endTime);

  if (
    Number.isNaN(startTime.getTime()) ||
    Number.isNaN(endTime.getTime()) ||
    endTime.getTime() <= startTime.getTime()
  ) {
    return null;
  }

  return Math.round((endTime.getTime() - startTime.getTime()) / (60 * 1000));
}

async function resolveHostContact(host) {
  if (typeof host?.email === "string" && host.email.trim() !== "") {
    return {
      name: host?.name?.trim() || "Host",
      email: host.email.trim(),
    };
  }

  if (HOST_EMAIL_OVERRIDE) {
    return {
      name: host?.name?.trim() || "Host",
      email: HOST_EMAIL_OVERRIDE,
    };
  }

  return {
    name: host?.name?.trim() || "Host",
    email: null,
  };
}

async function resolveHostContactSafely(host) {
  try {
    return await resolveHostContact(host);
  } catch (error) {
    console.error("Failed to resolve host email:", error);

    return {
      name: host?.name?.trim() || "Host",
      email: HOST_EMAIL_OVERRIDE || null,
    };
  }
}

function buildLayout({ title, introHtml, detailsHtml, footerText }) {
  return `
    <div style="margin:0;padding:24px;background-color:#f3f4f6;">
      <div style="max-width:640px;margin:0 auto;background-color:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;font-family:Arial,sans-serif;color:#111827;">
        <div style="padding:24px 24px 16px;background-color:#eff6ff;border-bottom:1px solid #dbeafe;">
          <h1 style="margin:0;font-size:24px;line-height:32px;font-weight:700;color:#1d4ed8;">
            ${escapeHtml(title)}
          </h1>
        </div>
        <div style="padding:24px;">
          <div style="font-size:15px;line-height:24px;color:#374151;">
            ${introHtml}
          </div>
          <div style="margin-top:20px;">
            ${detailsHtml}
          </div>
          <p style="margin:20px 0 0;font-size:13px;line-height:20px;color:#6b7280;">
            ${escapeHtml(footerText)}
          </p>
        </div>
      </div>
    </div>
  `;
}

function buildDetailsBox({ booking, eventType, hostName }) {
  const durationMinutes = getDurationMinutes(booking, eventType);

  return `
    <div style="border:1px solid #e5e7eb;border-radius:12px;background-color:#f9fafb;padding:16px;">
      <p style="margin:0 0 10px;font-size:14px;line-height:20px;color:#111827;">
        <strong>Event:</strong> ${escapeHtml(eventType?.title || "Untitled event")}
      </p>
      <p style="margin:0 0 10px;font-size:14px;line-height:20px;color:#111827;">
        <strong>Host:</strong> ${escapeHtml(hostName)}
      </p>
      <p style="margin:0 0 10px;font-size:14px;line-height:20px;color:#111827;">
        <strong>Date:</strong> ${escapeHtml(formatDateTimeUtc(booking?.startTime))}
      </p>
      <p style="margin:0;font-size:14px;line-height:20px;color:#111827;">
        <strong>Duration:</strong> ${escapeHtml(
          durationMinutes ? `${durationMinutes} mins` : "N/A"
        )}
      </p>
    </div>
  `;
}

async function sendEmail({ to, subject, html }) {
  const client = getResendClient();

  if (!client || typeof to !== "string" || to.trim() === "") {
    return;
  }

  await client.emails.send({
    from: FROM_EMAIL,
    to: to.trim(),
    subject,
    html,
  });
}

export async function sendBookingConfirmationEmail({
  booking,
  eventType,
  host,
}) {
  const client = getResendClient();

  if (!client) {
    return;
  }

  const hostContact = await resolveHostContactSafely(host);
  const hostName = hostContact.name || host?.name || "Host";
  const guestSubject = `✅ Booking Confirmed: ${eventType.title}`;
  const hostSubject = `📅 New Booking: ${booking.guestName} — ${eventType.title}`;
  const detailsHtml = buildDetailsBox({
    booking,
    eventType,
    hostName,
  });

  const guestHtml = buildLayout({
    title: "Your booking is confirmed!",
    introHtml:
      '<p style="margin:0;">Thanks for booking. We&apos;ve reserved your time and included the details below.</p>',
    detailsHtml,
    footerText: "If you need to cancel, contact the host.",
  });

  const hostHtml = buildLayout({
    title: "New booking received",
    introHtml: `
      <p style="margin:0;">
        You have a new booking from
        <strong>${escapeHtml(booking.guestName)}</strong>
        (${escapeHtml(booking.guestEmail)}).
      </p>
    `,
    detailsHtml,
    footerText: "This notification was sent automatically from your booking page.",
  });

  await Promise.all([
    sendEmail({
      to: booking.guestEmail,
      subject: guestSubject,
      html: guestHtml,
    }),
    sendEmail({
      to: hostContact.email,
      subject: hostSubject,
      html: hostHtml,
    }),
  ]);
}

export async function sendCancellationEmail({ booking, eventType, host }) {
  const client = getResendClient();

  if (!client) {
    return;
  }

  const hostContact = await resolveHostContactSafely(host);
  const hostName = hostContact.name || host?.name || "Host";
  const subject = `❌ Booking Cancelled: ${eventType.title}`;
  const detailsHtml = buildDetailsBox({
    booking,
    eventType,
    hostName,
  });

  if (!hostContact.email && !hasWarnedMissingHostEmail) {
    console.warn(
      "Host email could not be resolved. Guest email will still be sent."
    );
    hasWarnedMissingHostEmail = true;
  }

  const guestHtml = buildLayout({
    title: "Your booking has been cancelled",
    introHtml:
      '<p style="margin:0;">This is a confirmation that your booking was cancelled.</p>',
    detailsHtml,
    footerText: "If this was unexpected, please reach out to the host directly.",
  });

  const hostHtml = buildLayout({
    title: "A booking was cancelled",
    introHtml: `
      <p style="margin:0;">
        The booking for <strong>${escapeHtml(booking.guestName)}</strong>
        (${escapeHtml(booking.guestEmail)}) has been cancelled.
      </p>
    `,
    detailsHtml,
    footerText: "This notification was sent automatically from your booking page.",
  });

  await Promise.all([
    sendEmail({
      to: booking.guestEmail,
      subject,
      html: guestHtml,
    }),
    sendEmail({
      to: hostContact.email,
      subject,
      html: hostHtml,
    }),
  ]);
}

export default {
  sendBookingConfirmationEmail,
  sendCancellationEmail,
};
