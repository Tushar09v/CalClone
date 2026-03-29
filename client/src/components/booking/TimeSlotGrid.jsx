function formatSlotTime(dateString) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(dateString));
}

export default function TimeSlotGrid({
  slots,
  selectedSlot,
  onSelectSlot,
  hostTimezone,
}) {
  if (!slots.length) {
    return (
      <div className="rounded-[24px] border border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
        No available times. Please select another date.
      </div>
    );
  }

  const guestTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {slots.map((slot) => {
          const isSelected = selectedSlot?.start === slot.start;

          return (
            <button
              key={slot.start}
              type="button"
              onClick={() => onSelectSlot(slot)}
              className={[
                "rounded-2xl border px-4 py-3 text-sm font-semibold transition-[transform,background-color,border-color,color,box-shadow] duration-200",
                isSelected
                  ? "border-slate-950 bg-slate-950 text-white shadow-[0_14px_28px_rgba(15,23,42,0.14)]"
                  : "border-slate-200 bg-white/85 text-slate-700 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:text-slate-950",
              ].join(" ")}
            >
              {formatSlotTime(slot.start)}
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-xs text-slate-500">
        Times shown in {guestTimezone}. Host timezone: {hostTimezone}.
      </p>
    </div>
  );
}
