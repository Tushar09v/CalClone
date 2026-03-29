import { useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import { CalendarClock, X } from "lucide-react";

import { getSlots } from "../../api/availability.api";
import BookingCalendar from "../booking/BookingCalendar";
import TimeSlotGrid from "../booking/TimeSlotGrid";
import Button from "../ui/Button";

function formatBookingDateTime(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return format(date, "EEEE, MMMM d, yyyy 'at' h:mm a");
}

export default function RescheduleBookingModal({
  booking,
  isOpen,
  onClose,
  onReschedule,
  loading,
}) {
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [hostTimezone, setHostTimezone] = useState("UTC");
  const [error, setError] = useState(null);

  const latestSlotsRequestRef = useRef(0);
  const bookingStartDate = useMemo(
    () => (booking?.startTime ? new Date(booking.startTime) : null),
    [booking?.startTime]
  );

  useEffect(() => {
    if (!isOpen || !bookingStartDate || Number.isNaN(bookingStartDate.getTime())) {
      return;
    }

    setSelectedDate(bookingStartDate);
    setSelectedSlot(null);
    setError(null);
  }, [bookingStartDate, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape" && !loading) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, loading, onClose]);

  useEffect(() => {
    if (!isOpen || !booking?.eventTypeId || !selectedDate) {
      return;
    }

    let isActive = true;

    async function loadSlots() {
      latestSlotsRequestRef.current += 1;
      const requestId = latestSlotsRequestRef.current;

      setSlotsLoading(true);
      setError(null);
      setSelectedSlot(null);

      try {
        const response = await getSlots(
          booking.eventTypeId,
          format(selectedDate, "yyyy-MM-dd")
        );

        if (!isActive || latestSlotsRequestRef.current !== requestId) {
          return;
        }

        setSlots(Array.isArray(response?.data?.slots) ? response.data.slots : []);
        setHostTimezone(response?.data?.hostTimezone || "UTC");
      } catch (slotsError) {
        if (!isActive || latestSlotsRequestRef.current !== requestId) {
          return;
        }

        setSlots([]);
        setError(
          slotsError?.message ||
            "Unable to load available times for the selected date."
        );
      } finally {
        if (isActive && latestSlotsRequestRef.current === requestId) {
          setSlotsLoading(false);
        }
      }
    }

    loadSlots();

    return () => {
      isActive = false;
    };
  }, [booking?.eventTypeId, isOpen, selectedDate]);

  if (!isOpen || !booking) {
    return null;
  }

  async function handleSlotSelect(slot) {
    if (loading) {
      return;
    }

    setSelectedSlot(slot);
    setError(null);

    try {
      await onReschedule(booking, slot);
    } catch (rescheduleError) {
      setError(
        rescheduleError?.message || "Failed to reschedule booking."
      );
      setSelectedSlot(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/30 px-4 py-8 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={() => {
        if (!loading) {
          onClose();
        }
      }}
    >
      <div
        className="modal-transition app-panel-strong mx-auto w-full max-w-5xl rounded-[32px]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
              <CalendarClock className="h-3.5 w-3.5" />
              Reschedule booking
            </div>
            <h2 className="mt-3 text-2xl font-extrabold text-slate-950">
              {booking.eventType?.title || booking.eventTitle || "Untitled event"}
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Current time: {formatBookingDateTime(booking.startTime)}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Select a new slot below. Choosing a time updates the booking immediately.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Close reschedule modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 py-6">
          {error ? (
            <div className="mb-5 rounded-[24px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <div className="app-panel rounded-[28px] p-5">
              <BookingCalendar
                selectedDate={selectedDate}
                onDateSelect={setSelectedDate}
                eventTypeId={booking.eventTypeId}
              />
            </div>

            <div className="app-panel rounded-[28px] p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-950">
                    Available slots
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {selectedDate
                      ? format(selectedDate, "EEEE, MMMM d")
                      : "Choose a date to see times."}
                  </p>
                </div>

                {loading ? (
                  <Button size="sm" loading>
                    Updating
                  </Button>
                ) : null}
              </div>

              <div className="mt-5 max-h-[420px] overflow-y-auto pr-1">
                {slotsLoading ? (
                  <div className="rounded-[24px] border border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                    Loading available times...
                  </div>
                ) : (
                  <TimeSlotGrid
                    slots={slots}
                    selectedSlot={selectedSlot}
                    onSelectSlot={handleSlotSelect}
                    hostTimezone={hostTimezone}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
