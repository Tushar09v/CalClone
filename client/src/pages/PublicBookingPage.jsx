import { useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import { ArrowLeft, Clock3, Globe } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { getSlots } from "../api/availability.api";
import { createBooking } from "../api/bookings.api";
import { getPublicEventType } from "../api/eventTypes.api";
import BookingForm from "../components/booking/BookingForm";
import BookingCalendar from "../components/booking/BookingCalendar";
import TimeSlotGrid from "../components/booking/TimeSlotGrid";

const BOOKING_PAGE_NOT_FOUND = "This booking page is unavailable.";

function formatSelectedDate(date) {
  return format(date, "EEEE, MMMM d");
}

function getInitials(name) {
  if (!name || typeof name !== "string") {
    return "?";
  }

  return name.trim().charAt(0).toUpperCase() || "?";
}

export default function PublicBookingPage() {
  const { username, slug } = useParams();
  const navigate = useNavigate();
  const guestTimezone = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    []
  );

  const [eventType, setEventType] = useState(null);
  const [host, setHost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(null);
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [step, setStep] = useState("calendar");
  const [error, setError] = useState(null);
  const [hostTimezone, setHostTimezone] = useState("UTC");

  const latestSlotsRequestRef = useRef(0);

  useEffect(() => {
    let isActive = true;

    async function fetchPublicEventType() {
      setLoading(true);
      setError(null);
      setSelectedDate(null);
      setSelectedSlot(null);
      setSlots([]);
      setStep("calendar");

      try {
        const response = await getPublicEventType(username, slug);

        if (!isActive) {
          return;
        }

        setEventType(response?.data?.eventType ?? null);
        setHost(response?.data?.host ?? null);
      } catch (fetchError) {
        if (!isActive) {
          return;
        }

        if (fetchError?.response?.status === 404) {
          setError(BOOKING_PAGE_NOT_FOUND);
          setEventType(null);
          setHost(null);
        } else {
          setError(
            fetchError?.message ||
              "We couldn't load this booking page right now."
          );
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    fetchPublicEventType();

    return () => {
      isActive = false;
    };
  }, [slug, username]);

  async function handleDateSelect(date) {
    if (!eventType?.id) {
      return;
    }

    latestSlotsRequestRef.current += 1;
    const requestId = latestSlotsRequestRef.current;

    setSelectedDate(date);
    setSelectedSlot(null);
    setSlots([]);
    setStep("slots");
    setSlotsLoading(true);
    setError(null);

    try {
      const response = await getSlots(eventType.id, format(date, "yyyy-MM-dd"));

      if (latestSlotsRequestRef.current !== requestId) {
        return;
      }

      setSlots(Array.isArray(response?.data?.slots) ? response.data.slots : []);
      setHostTimezone(response?.data?.hostTimezone || "UTC");
    } catch (slotsError) {
      if (latestSlotsRequestRef.current !== requestId) {
        return;
      }

      setSlots([]);
      setError(
        slotsError?.message ||
          "Unable to load available times for that date."
      );
    } finally {
      if (latestSlotsRequestRef.current === requestId) {
        setSlotsLoading(false);
      }
    }
  }

  function handleSlotSelect(slot) {
    setSelectedSlot(slot);
    setStep("form");
    setError(null);
  }

  function handleBackFromSlots() {
    setStep("calendar");
    setSelectedDate(null);
    setSelectedSlot(null);
    setSlots([]);
    setError(null);
  }

  function handleBackFromForm() {
    setStep("slots");
    setSelectedSlot(null);
    setError(null);
  }

  async function handleBookingSubmit({ guestName, guestEmail }) {
    if (!eventType?.id || !selectedSlot?.start) {
      return;
    }

    setBookingLoading(true);
    setError(null);

    try {
      const response = await createBooking({
        eventTypeId: eventType.id,
        guestName,
        guestEmail,
        startTime: selectedSlot.start,
      });

      const bookingId = response?.data?.bookingId;
      const params = new URLSearchParams({
        id: String(bookingId ?? ""),
        name: guestName,
        event: eventType.title,
        start: selectedSlot.start,
      });

      navigate(`/booking/success?${params.toString()}`, {
        replace: true,
        state: {
          backTo: `/${username}/${slug}`,
        },
      });
    } catch (bookingError) {
      if (
        bookingError?.response?.status === 409 ||
        bookingError?.code === "SLOT_UNAVAILABLE"
      ) {
        setError("This slot is no longer available. Please choose another time.");
        setSlots((currentSlots) =>
          currentSlots.filter((slot) => slot.start !== selectedSlot.start)
        );
        setSelectedSlot(null);
        setStep("slots");
      } else {
        setError(
          bookingError?.message ||
            "We couldn't complete your booking. Please try again."
        );
      }
    } finally {
      setBookingLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6">
        <div className="app-panel-strong page-transition rounded-[28px] px-8 py-10 text-center text-sm text-slate-500">
          Loading booking page...
        </div>
      </div>
    );
  }

  if (error === BOOKING_PAGE_NOT_FOUND) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6">
        <div className="app-panel-strong page-transition w-full max-w-lg rounded-[32px] px-8 py-12 text-center">
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-[28px] bg-slate-950 text-5xl shadow-sm">
            🗓️
          </div>
          <h1 className="mt-6 text-3xl font-extrabold tracking-[-0.06em] text-slate-950">
            This booking page doesn&apos;t exist
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            The link may have been removed, renamed, or shared incorrectly. Try
            heading back to the homepage to start again.
          </p>
          <Link
            to="/"
            className="mt-8 inline-flex rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-black"
          >
            Go to homepage
          </Link>
        </div>
      </div>
    );
  }

  const slotDate = selectedSlot ? new Date(selectedSlot.start) : null;

  return (
    <div className="page-transition min-h-screen px-4 py-4 md:px-6 md:py-6">
      <div className="app-panel-strong mx-auto flex min-h-[calc(100vh-2rem)] w-full max-w-[1400px] flex-col overflow-hidden rounded-[36px] lg:min-h-[calc(100vh-3rem)] lg:flex-row">
        <aside className="w-full border-b border-slate-200 bg-white/78 p-6 md:p-8 lg:min-h-full lg:w-[38%] lg:border-b-0 lg:border-r lg:p-10">
          <div className="flex h-full flex-col">
            <span className="inline-flex w-fit rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-slate-400 shadow-sm">
              Book with {host?.name || "Host"}
            </span>

            <div className="mt-6 flex h-14 w-14 items-center justify-center rounded-[20px] bg-slate-950 text-lg font-extrabold text-white shadow-sm">
              {getInitials(host?.name)}
            </div>

            <p className="mt-6 text-sm font-semibold text-slate-500">
              {host?.name || "Host"}
            </p>

            <h1 className="mt-4 text-4xl font-extrabold tracking-[-0.07em] text-slate-950 md:text-5xl">
              {eventType?.title || "Untitled event"}
            </h1>

            <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-slate-600">
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 shadow-sm">
                <Clock3 className="h-4 w-4" />
                <span>{eventType?.duration ?? 0} mins</span>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 shadow-sm">
                <Globe className="h-4 w-4" />
                <span>{guestTimezone}</span>
              </div>
            </div>

            {eventType?.description ? (
              <p className="mt-6 max-w-xl text-base leading-8 text-slate-500">
                {eventType.description}
              </p>
            ) : null}

            <div className="mt-auto rounded-[28px] border border-slate-200 bg-white/90 p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
                Your timezone
              </p>
              <p className="mt-2 text-sm font-semibold text-slate-900">
                {guestTimezone}
              </p>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Available times are converted for you automatically so booking
                stays clear and fast.
              </p>
            </div>
          </div>
        </aside>

        <main className="flex-1 p-6 md:p-8 lg:p-10">
          <div className="mx-auto w-full max-w-3xl">
            {error && error !== BOOKING_PAGE_NOT_FOUND ? (
              <div className="mb-4 rounded-[24px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            {step === "calendar" ? (
              <div className="app-panel page-transition rounded-[32px] p-6 md:p-8">
                <BookingCalendar
                  selectedDate={selectedDate}
                  onDateSelect={handleDateSelect}
                  eventTypeId={eventType?.id}
                />
              </div>
            ) : null}

            {step === "slots" && selectedDate ? (
              <div className="app-panel page-transition rounded-[32px] p-6 md:p-8">
                <button
                  type="button"
                  onClick={handleBackFromSlots}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition-colors hover:text-slate-900"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>

                <div className="mt-5">
                  <h2 className="text-2xl font-extrabold text-slate-950">
                    {formatSelectedDate(selectedDate)}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Select an available time. Times are shown in your local
                    timezone.
                  </p>
                </div>

                <div className="mt-6 max-h-[420px] overflow-y-auto pr-1">
                  {slotsLoading ? (
                    <div className="rounded-[24px] border border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                      Loading available times...
                    </div>
                  ) : slots.length === 0 ? (
                    <div className="rounded-[24px] border border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                      No available times on this date.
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
            ) : null}

            {step === "form" && selectedSlot && slotDate ? (
              <div className="app-panel page-transition rounded-[32px] p-6 md:p-8">
                <button
                  type="button"
                  onClick={handleBackFromForm}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition-colors hover:text-slate-900"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>

                <div className="mt-5 rounded-[24px] border border-slate-200 bg-slate-50 px-4 py-4">
                  <p className="text-sm font-semibold text-slate-900">
                    {eventType?.title}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {format(slotDate, "EEEE, MMMM d, yyyy")} at{" "}
                    {format(slotDate, "h:mm a")}
                  </p>
                </div>

                <div className="mt-6">
                  <BookingForm
                    selectedSlot={selectedSlot}
                    eventType={eventType}
                    hostTimezone={hostTimezone}
                    onSubmit={handleBookingSubmit}
                    loading={bookingLoading}
                  />
                </div>
              </div>
            ) : null}
          </div>
        </main>
      </div>
    </div>
  );
}
