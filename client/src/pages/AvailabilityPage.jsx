import { useCallback, useEffect, useRef, useState } from "react";

import {
  createDateOverride,
  deleteDateOverride,
  getAvailability,
  getDateOverrides,
  saveAvailability,
} from "../api/availability.api";
import DateOverrideModal from "../components/availability/DateOverrideModal";
import DayScheduleRow from "../components/availability/DayScheduleRow";
import TimezoneSelect from "../components/availability/TimezoneSelect";
import Button from "../components/ui/Button";
import { useToast } from "../context/ToastContext";

const DAY_ORDER = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

const DEFAULT_DAY_TIMES = {
  startTime: "09:00",
  endTime: "17:00",
};

function createDefaultSchedule() {
  return DAY_ORDER.map((day) => ({
    day,
    isEnabled: false,
    startTime: null,
    endTime: null,
  }));
}

function getTodayDateInputValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function normalizeSchedule(schedule) {
  const scheduleByDay = new Map(
    Array.isArray(schedule)
      ? schedule.map((entry) => [
          entry?.day,
          {
            day: entry?.day,
            isEnabled: Boolean(entry?.isEnabled),
            startTime: entry?.startTime ?? null,
            endTime: entry?.endTime ?? null,
          },
        ])
      : []
  );

  return DAY_ORDER.map((day) => {
    const entry = scheduleByDay.get(day);

    if (!entry) {
      return {
        day,
        isEnabled: false,
        startTime: null,
        endTime: null,
      };
    }

    return {
      day,
      isEnabled: Boolean(entry.isEnabled),
      startTime: entry.isEnabled
        ? entry.startTime ?? DEFAULT_DAY_TIMES.startTime
        : null,
      endTime: entry.isEnabled ? entry.endTime ?? DEFAULT_DAY_TIMES.endTime : null,
    };
  });
}

function normalizeDateOverrideEntry(entry) {
  return {
    id: entry?.id ?? null,
    date: entry?.date ?? "",
    isUnavailable: Boolean(entry?.isUnavailable),
    startTime: entry?.startTime ?? null,
    endTime: entry?.endTime ?? null,
  };
}

function sortDateOverrides(overrides) {
  return [...overrides].sort((left, right) => left.date.localeCompare(right.date));
}

function extractAvailabilityState(response) {
  return {
    timezone: response?.data?.timezone ?? "UTC",
    schedule: normalizeSchedule(response?.data?.schedule),
  };
}

function extractDateOverrides(response) {
  const overrides = Array.isArray(response?.data?.dateOverrides)
    ? response.data.dateOverrides
    : [];

  return sortDateOverrides(overrides.map(normalizeDateOverrideEntry));
}

function serializeAvailability(timezone, schedule) {
  return JSON.stringify({
    timezone,
    schedule,
  });
}

function formatOverrideDate(value) {
  if (!value) {
    return "-";
  }

  const date = new Date(`${value}T00:00:00Z`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatOverrideHours(override) {
  if (override.isUnavailable || !override.startTime || !override.endTime) {
    return "";
  }

  return `${override.startTime} - ${override.endTime}`;
}

export default function AvailabilityPage() {
  const [schedule, setSchedule] = useState(createDefaultSchedule);
  const [timezone, setTimezone] = useState("UTC");
  const [dateOverrides, setDateOverrides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [error, setError] = useState(null);
  const [isOverrideModalOpen, setIsOverrideModalOpen] = useState(false);
  const [overrideSaving, setOverrideSaving] = useState(false);
  const [deletingOverrideId, setDeletingOverrideId] = useState(null);

  const initialStateRef = useRef(
    serializeAvailability("UTC", createDefaultSchedule())
  );
  const { showToast } = useToast();
  const today = getTodayDateInputValue();

  const syncDirtyState = useCallback((nextTimezone, nextSchedule) => {
    setIsDirty(
      serializeAvailability(nextTimezone, nextSchedule) !== initialStateRef.current
    );
  }, []);

  const fetchAvailabilityData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [availabilityResponse, overridesResponse] = await Promise.all([
        getAvailability(),
        getDateOverrides(),
      ]);
      const nextAvailability = extractAvailabilityState(availabilityResponse);

      setTimezone(nextAvailability.timezone);
      setSchedule(nextAvailability.schedule);
      setDateOverrides(extractDateOverrides(overridesResponse));
      initialStateRef.current = serializeAvailability(
        nextAvailability.timezone,
        nextAvailability.schedule
      );
      setIsDirty(false);
    } catch (fetchError) {
      setError(fetchError?.message || "Failed to load availability settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAvailabilityData();
  }, [fetchAvailabilityData]);

  function handleDayToggle(day, options = {}) {
    const nextSchedule = schedule.map((entry) => {
      if (entry.day !== day) {
        return entry;
      }

      const nextIsEnabled =
        typeof options.forceValue === "boolean" ? options.forceValue : !entry.isEnabled;

      if (!nextIsEnabled) {
        return {
          ...entry,
          isEnabled: false,
          startTime: options.clearTimes ? null : entry.startTime,
          endTime: options.clearTimes ? null : entry.endTime,
        };
      }

      return {
        ...entry,
        isEnabled: true,
        startTime: entry.startTime || DEFAULT_DAY_TIMES.startTime,
        endTime: entry.endTime || DEFAULT_DAY_TIMES.endTime,
      };
    });

    setSchedule(nextSchedule);
    syncDirtyState(timezone, nextSchedule);
  }

  function handleTimeChange(day, field, value) {
    const nextSchedule = schedule.map((entry) =>
      entry.day === day
        ? {
            ...entry,
            [field]: value,
          }
        : entry
    );

    setSchedule(nextSchedule);
    syncDirtyState(timezone, nextSchedule);
  }

  function handleTimezoneChange(nextTimezone) {
    setTimezone(nextTimezone);
    syncDirtyState(nextTimezone, schedule);
  }

  async function handleSave() {
    setSaving(true);
    setError(null);

    try {
      await saveAvailability({
        timezone,
        schedule,
      });

      initialStateRef.current = serializeAvailability(timezone, schedule);
      setIsDirty(false);
      showToast("Availability updated successfully.");
    } catch (saveError) {
      const message = saveError?.message || "Failed to save availability.";

      setError(message);
      showToast(message, "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateOverride(payload) {
    setOverrideSaving(true);

    try {
      const response = await createDateOverride(payload);
      const nextOverride = normalizeDateOverrideEntry(response?.data?.dateOverride);

      setDateOverrides((currentOverrides) =>
        sortDateOverrides(
          [
            ...currentOverrides.filter(
              (override) =>
                override.id !== nextOverride.id && override.date !== nextOverride.date
            ),
            nextOverride,
          ].filter((override) => override.id !== null)
        )
      );
      setIsOverrideModalOpen(false);
      showToast("Date override saved successfully.");
    } catch (createError) {
      showToast(createError?.message || "Failed to save date override.", "error");
      throw createError;
    } finally {
      setOverrideSaving(false);
    }
  }

  async function handleDeleteOverride(id) {
    setDeletingOverrideId(id);

    try {
      await deleteDateOverride(id);
      setDateOverrides((currentOverrides) =>
        currentOverrides.filter((override) => override.id !== id)
      );
      showToast("Date override deleted.");
    } catch (deleteError) {
      showToast(deleteError?.message || "Failed to delete date override.", "error");
    } finally {
      setDeletingOverrideId(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="inline-flex rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-slate-400 shadow-sm">
            Controls
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-[-0.06em] text-slate-950 sm:text-4xl">
            Availability
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Configure times when you are available for bookings.
          </p>
        </div>
      </div>

      <div className="mt-8 space-y-6">
        {error ? (
          <div className="rounded-[24px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        {loading ? (
          <div className="app-panel rounded-[28px] px-6 py-16 text-center text-sm text-slate-500">
            Loading availability settings...
          </div>
        ) : (
          <>
            <section className="app-panel rounded-[28px]">
              <div className="border-b border-slate-100 px-6 py-5">
                <h2 className="text-sm font-extrabold text-slate-950">Timezone</h2>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Choose the timezone used when showing your booking availability.
                </p>
              </div>
              <div className="px-6 py-5">
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Timezone
                </label>
                <TimezoneSelect value={timezone} onChange={handleTimezoneChange} />
              </div>
            </section>

            <section className="app-panel rounded-[28px]">
              <div className="border-b border-slate-100 px-6 py-5">
                <h2 className="text-sm font-extrabold text-slate-950">Weekly hours</h2>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Set the days and times you are available to accept bookings.
                </p>
              </div>
              <div className="px-6 py-2">
                {schedule.map((dayData) => (
                  <DayScheduleRow
                    key={dayData.day}
                    dayData={dayData}
                    onToggle={handleDayToggle}
                    onChange={handleTimeChange}
                  />
                ))}
              </div>
            </section>

            <section className="app-panel rounded-[28px]">
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-950">
                    Date Overrides
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Override your weekly schedule for specific dates.
                  </p>
                </div>

                <Button
                  size="sm"
                  onClick={() => setIsOverrideModalOpen(true)}
                  disabled={overrideSaving}
                >
                  Add Override
                </Button>
              </div>

              <div className="px-6 py-5">
                {dateOverrides.length === 0 ? (
                  <div className="rounded-[24px] border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                    No date overrides yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200">
                      <thead>
                        <tr>
                          <th className="pb-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
                            Date
                          </th>
                          <th className="pb-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
                            Status
                          </th>
                          <th className="pb-3 text-right text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {dateOverrides.map((override) => (
                          <tr key={override.id}>
                            <td className="py-4 text-sm font-semibold text-slate-950">
                              {formatOverrideDate(override.date)}
                            </td>
                            <td className="py-4 text-sm text-slate-500">
                              <p className="font-semibold text-slate-900">
                                {override.isUnavailable
                                  ? "Unavailable"
                                  : "Custom hours"}
                              </p>
                              {formatOverrideHours(override) ? (
                                <p className="mt-1 text-xs text-slate-500">
                                  {formatOverrideHours(override)}
                                </p>
                              ) : null}
                            </td>
                            <td className="py-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteOverride(override.id)}
                                disabled={deletingOverrideId === override.id}
                                className="rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {deletingOverrideId === override.id
                                  ? "Deleting..."
                                  : "Delete"}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>

            <div className="flex justify-end border-t border-slate-200 pt-6">
              <Button disabled={!isDirty} loading={saving} onClick={handleSave}>
                Save Availability
              </Button>
            </div>
          </>
        )}
      </div>

      <DateOverrideModal
        isOpen={isOverrideModalOpen}
        onClose={() => {
          if (!overrideSaving) {
            setIsOverrideModalOpen(false);
          }
        }}
        onSubmit={handleCreateOverride}
        loading={overrideSaving}
        today={today}
      />
    </div>
  );
}
