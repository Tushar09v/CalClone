import { useEffect, useMemo, useState } from "react";
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfDay,
  endOfMonth,
  format,
  isPast,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";

const DAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export default function BookingCalendar({
  selectedDate,
  onDateSelect,
  eventTypeId,
}) {
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(new Date()));

  useEffect(() => {
    setCurrentMonth(startOfMonth(selectedDate || new Date()));
  }, [eventTypeId, selectedDate]);

  const todayMonth = startOfMonth(new Date());
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);

  const calendarDays = useMemo(() => {
    const firstCalendarDay = startOfWeek(monthStart, { weekStartsOn: 0 });
    const lastCalendarDay = addDays(firstCalendarDay, 41);

    return eachDayOfInterval({
      start: firstCalendarDay,
      end: lastCalendarDay,
    });
  }, [monthStart]);

  const canGoPrevious = !isSameMonth(monthStart, todayMonth);

  function handlePreviousMonth() {
    if (!canGoPrevious) {
      return;
    }

    const previousMonth = startOfMonth(subMonths(currentMonth, 1));

    if (previousMonth < todayMonth) {
      setCurrentMonth(todayMonth);
      return;
    }

    setCurrentMonth(previousMonth);
  }

  function handleNextMonth() {
    setCurrentMonth(startOfMonth(addMonths(currentMonth, 1)));
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={handlePreviousMonth}
          disabled={!canGoPrevious}
          className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <h2 className="text-lg font-extrabold text-slate-950">
          {format(monthStart, "MMMM yyyy")}
        </h2>

        <button
          type="button"
          onClick={handleNextMonth}
          className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-slate-50"
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-6 grid grid-cols-7 gap-y-3 text-center text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-400">
        {DAY_LABELS.map((label) => (
          <div key={label}>{label}</div>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-7 gap-y-3">
        {calendarDays.map((day) => {
          const inCurrentMonth = isSameMonth(day, monthStart);
          const selected = selectedDate ? isSameDay(day, selectedDate) : false;
          const today = isToday(day);
          const disabled = inCurrentMonth ? isPast(endOfDay(day)) && !today : true;

          const baseClasses =
            "mx-auto flex h-11 w-11 items-center justify-center rounded-2xl text-sm font-semibold transition-[transform,background-color,color,border-color] duration-200";

          if (!inCurrentMonth) {
            return (
              <div key={day.toISOString()} className="flex items-center justify-center">
                <span className={`${baseClasses} text-slate-300`}>{format(day, "d")}</span>
              </div>
            );
          }

          return (
            <div key={day.toISOString()} className="flex items-center justify-center">
              <button
                type="button"
                onClick={() => onDateSelect(day)}
                disabled={disabled}
                className={[
                  baseClasses,
                  selected
                    ? "bg-slate-950 text-white shadow-[0_14px_28px_rgba(15,23,42,0.14)]"
                    : disabled
                      ? "cursor-not-allowed text-slate-300"
                      : today
                        ? "border border-[rgba(49,88,255,0.2)] bg-white text-slate-950 hover:-translate-y-0.5 hover:bg-[rgba(49,88,255,0.06)]"
                        : "border border-transparent bg-transparent text-slate-700 hover:-translate-y-0.5 hover:border-slate-200 hover:bg-white",
                ].join(" ")}
                aria-pressed={selected}
                aria-label={format(day, "EEEE, MMMM d, yyyy")}
              >
                {format(day, "d")}
              </button>
            </div>
          );
        })}
      </div>

      <p className="mt-6 text-sm text-slate-500">
        Select a day to see available time slots.
      </p>
    </div>
  );
}
