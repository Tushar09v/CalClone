import { Trash2 } from "lucide-react";

const TIME_OPTIONS = Array.from({ length: 48 }, (_, index) => {
  const hours = Math.floor(index / 2);
  const minutes = index % 2 === 0 ? "00" : "30";
  const value = `${String(hours).padStart(2, "0")}:${minutes}`;
  const period = hours >= 12 ? "PM" : "AM";
  const displayHour = hours % 12 || 12;
  const label = `${displayHour}:${minutes} ${period}`;

  return {
    value,
    label,
  };
});

function formatDayLabel(day) {
  return day.charAt(0) + day.slice(1).toLowerCase();
}

export default function DayScheduleRow({ dayData, onChange, onToggle }) {
  return (
    <div className="flex flex-col gap-3 border-b border-slate-100 py-4 last:border-b-0 md:flex-row md:items-center md:gap-4">
      <div className="flex min-w-0 items-center gap-4">
        <button
          type="button"
          onClick={() => onToggle(dayData.day)}
          className={[
            "relative inline-flex h-6 w-11 cursor-pointer rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[rgba(49,88,255,0.18)] focus:ring-offset-2",
            dayData.isEnabled ? "bg-slate-950" : "bg-slate-200",
          ].join(" ")}
          aria-pressed={dayData.isEnabled}
          aria-label={`Toggle ${formatDayLabel(dayData.day)} availability`}
        >
          <span
            className={[
              "inline-block h-5 w-5 transform rounded-full bg-white transition-transform",
              dayData.isEnabled ? "translate-x-5" : "translate-x-0.5",
            ].join(" ")}
          />
        </button>

        <span className="w-28 text-sm font-semibold text-slate-700">
          {formatDayLabel(dayData.day)}
        </span>
      </div>

      {dayData.isEnabled ? (
        <>
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor={`${dayData.day}-start-time`}>
              {formatDayLabel(dayData.day)} start time
            </label>
            <select
              id={`${dayData.day}-start-time`}
              value={dayData.startTime ?? "09:00"}
              onChange={(event) =>
                onChange(dayData.day, "startTime", event.target.value)
              }
              className="min-w-[140px] rounded-2xl border border-slate-200 bg-white/85 px-3 py-2 text-sm text-slate-700 shadow-sm outline-none transition focus:border-[rgba(49,88,255,0.4)] focus:ring-2 focus:ring-[rgba(49,88,255,0.1)]"
            >
              {TIME_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <span className="text-sm text-slate-400">-</span>

            <label className="sr-only" htmlFor={`${dayData.day}-end-time`}>
              {formatDayLabel(dayData.day)} end time
            </label>
            <select
              id={`${dayData.day}-end-time`}
              value={dayData.endTime ?? "17:00"}
              onChange={(event) => onChange(dayData.day, "endTime", event.target.value)}
              className="min-w-[140px] rounded-2xl border border-slate-200 bg-white/85 px-3 py-2 text-sm text-slate-700 shadow-sm outline-none transition focus:border-[rgba(49,88,255,0.4)] focus:ring-2 focus:ring-[rgba(49,88,255,0.1)]"
            >
              {TIME_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() =>
              onToggle(dayData.day, {
                forceValue: false,
                clearTimes: true,
              })
            }
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl text-slate-400 transition-[transform,background-color,color] duration-200 hover:-translate-y-0.5 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-[rgba(49,88,255,0.18)] focus:ring-offset-2"
            aria-label={`Disable ${formatDayLabel(dayData.day)}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </>
      ) : (
        <div className="text-sm text-slate-400">Unavailable</div>
      )}
    </div>
  );
}
