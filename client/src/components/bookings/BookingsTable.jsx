import StatusBadge from "./StatusBadge";

function formatDateTime(value) {
  if (!value) {
    return "-";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  const formatter = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  });

  const parts = formatter.formatToParts(date);
  const valueByType = Object.fromEntries(parts.map((part) => [part.type, part.value]));

  return `${valueByType.weekday}, ${valueByType.month} ${valueByType.day} · ${valueByType.hour}:${valueByType.minute} ${valueByType.dayPeriod}`;
}

function getEventTitle(booking) {
  return booking?.eventType?.title || booking?.eventTitle || "Untitled event";
}

export default function BookingsTable({
  bookings,
  activeTab,
  onCancelClick,
  onRescheduleClick,
}) {
  const showActions = activeTab === "upcoming";

  return (
    <div className="app-panel overflow-hidden rounded-[28px]">
      <table className="min-w-full divide-y divide-slate-200">
        <thead className="bg-slate-50/80">
          <tr className="border-b">
            <th
              scope="col"
              className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-400"
            >
              Guest Name
            </th>
            <th
              scope="col"
              className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-400"
            >
              Guest Email
            </th>
            <th
              scope="col"
              className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-400"
            >
              Event Type
            </th>
            <th
              scope="col"
              className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-400"
            >
              Date &amp; Time
            </th>
            <th
              scope="col"
              className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-400"
            >
              Status
            </th>
            {showActions ? (
              <th
                scope="col"
                className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-[0.2em] text-slate-400"
              >
                Actions
              </th>
            ) : null}
          </tr>
        </thead>

        <tbody className="bg-transparent">
          {bookings.map((booking) => (
            <tr
              key={booking.id}
              className="border-b border-slate-100 text-sm transition-colors duration-200 hover:bg-white/80"
            >
              <td className="px-6 py-4 text-sm font-semibold text-slate-950">
                {booking.guestName}
              </td>
              <td className="px-6 py-4 text-sm text-slate-500">{booking.guestEmail}</td>
              <td className="px-6 py-4 text-sm text-slate-700">{getEventTitle(booking)}</td>
              <td className="px-6 py-4 text-sm text-slate-700">
                {formatDateTime(booking.startTime)}
              </td>
              <td className="px-6 py-4">
                <StatusBadge status={booking.status} />
              </td>
              {showActions ? (
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onRescheduleClick(booking)}
                      className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-slate-50"
                    >
                      Reschedule
                    </button>
                    <button
                      type="button"
                      onClick={() => onCancelClick(booking.id, booking.guestName)}
                      className="rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-red-100"
                    >
                      Cancel
                    </button>
                  </div>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
