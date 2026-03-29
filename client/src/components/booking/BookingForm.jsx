import { useMemo, useState } from "react";
import { format } from "date-fns";

import Button from "../ui/Button";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;

function getFieldErrors({ guestName, guestEmail }) {
  const nextErrors = {};

  if (!guestName.trim()) {
    nextErrors.guestName = "Full name is required.";
  }

  if (!guestEmail.trim()) {
    nextErrors.guestEmail = "Email address is required.";
  } else if (!EMAIL_REGEX.test(guestEmail.trim())) {
    nextErrors.guestEmail = "Enter a valid email address.";
  }

  return nextErrors;
}

export default function BookingForm({
  selectedSlot,
  eventType,
  hostTimezone,
  onSubmit,
  loading,
}) {
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [touched, setTouched] = useState({});
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const slotDate = useMemo(() => new Date(selectedSlot.start), [selectedSlot.start]);
  const validationErrors = getFieldErrors({ guestName, guestEmail });

  function shouldShowError(field) {
    return Boolean(validationErrors[field] && (touched[field] || submitAttempted));
  }

  function handleBlur(field) {
    setTouched((currentTouched) => ({
      ...currentTouched,
      [field]: true,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitAttempted(true);

    const errors = getFieldErrors({ guestName, guestEmail });

    if (Object.keys(errors).length > 0) {
      return;
    }

    await onSubmit({
      guestName: guestName.trim(),
      guestEmail: guestEmail.trim(),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="rounded-[24px] border border-slate-200 bg-slate-50 px-4 py-4">
        <p className="text-sm font-semibold text-slate-900">
          {"\uD83D\uDCC5"} {format(slotDate, "EEEE, MMMM d, yyyy")} at{" "}
          {format(slotDate, "h:mm a")}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {eventType?.title} {hostTimezone ? `- Host timezone: ${hostTimezone}` : ""}
        </p>
      </div>

      <div>
        <label
          htmlFor="guest-name"
          className="mb-2 block text-sm font-semibold text-slate-700"
        >
          Full Name
        </label>
        <input
          id="guest-name"
          type="text"
          value={guestName}
          onChange={(event) => setGuestName(event.target.value)}
          onBlur={() => handleBlur("guestName")}
          className={[
            "app-input",
            shouldShowError("guestName")
              ? "border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-500/10"
              : "",
          ].join(" ")}
          placeholder="Enter your full name"
          autoComplete="name"
          required
        />
        {shouldShowError("guestName") ? (
          <p className="mt-2 text-sm text-red-600">{validationErrors.guestName}</p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor="guest-email"
          className="mb-2 block text-sm font-semibold text-slate-700"
        >
          Email Address
        </label>
        <input
          id="guest-email"
          type="email"
          value={guestEmail}
          onChange={(event) => setGuestEmail(event.target.value)}
          onBlur={() => handleBlur("guestEmail")}
          className={[
            "app-input",
            shouldShowError("guestEmail")
              ? "border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-500/10"
              : "",
          ].join(" ")}
          placeholder="Enter your email address"
          autoComplete="email"
          required
        />
        {shouldShowError("guestEmail") ? (
          <p className="mt-2 text-sm text-red-600">{validationErrors.guestEmail}</p>
        ) : null}
      </div>

      <Button type="submit" loading={loading} className="w-full">
        Confirm Booking
      </Button>
    </form>
  );
}
