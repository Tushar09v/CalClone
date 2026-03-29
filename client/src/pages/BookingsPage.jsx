import { useCallback, useEffect, useState } from "react";
import { Calendar } from "lucide-react";

import {
  cancelBooking,
  getAllBookings,
  rescheduleBooking,
} from "../api/bookings.api";
import RescheduleBookingModal from "../components/bookings/RescheduleBookingModal";
import BookingsTable from "../components/bookings/BookingsTable";
import EmptyState from "../components/ui/EmptyState";
import Modal from "../components/ui/Modal";
import { useToast } from "../context/ToastContext";

function extractBookings(response) {
  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.data?.bookings)) {
    return response.data.bookings;
  }

  return [];
}

const initialCancelModalState = {
  isOpen: false,
  bookingId: null,
  guestName: "",
};

const initialRescheduleModalState = {
  isOpen: false,
  booking: null,
};

export default function BookingsPage() {
  const [activeTab, setActiveTab] = useState("upcoming");
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelModal, setCancelModal] = useState(initialCancelModalState);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [rescheduleModal, setRescheduleModal] = useState(
    initialRescheduleModalState
  );
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [error, setError] = useState(null);

  const { showToast } = useToast();

  const fetchBookings = useCallback(async (tab) => {
    setLoading(true);
    setError(null);

    try {
      const response = await getAllBookings({ status: tab });
      setBookings(extractBookings(response));
    } catch (fetchError) {
      setError(fetchError?.message || "Failed to load bookings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings(activeTab);
  }, [activeTab, fetchBookings]);

  function openCancelModal(bookingId, guestName) {
    setCancelModal({
      isOpen: true,
      bookingId,
      guestName,
    });
  }

  function closeCancelModal() {
    if (cancelLoading) {
      return;
    }

    setCancelModal(initialCancelModalState);
  }

  function openRescheduleModal(booking) {
    setRescheduleModal({
      isOpen: true,
      booking,
    });
  }

  function closeRescheduleModal() {
    if (rescheduleLoading) {
      return;
    }

    setRescheduleModal(initialRescheduleModalState);
  }

  async function handleCancelConfirm() {
    if (!cancelModal.bookingId || cancelLoading) {
      return;
    }

    setCancelLoading(true);

    try {
      await cancelBooking(cancelModal.bookingId);
      await fetchBookings(activeTab);
      setCancelModal(initialCancelModalState);
      showToast("Booking cancelled successfully.");
    } catch (cancelError) {
      showToast(cancelError?.message || "Failed to cancel booking.", "error");
    } finally {
      setCancelLoading(false);
    }
  }

  async function handleReschedule(booking, slot) {
    if (!booking?.id || !slot?.start || rescheduleLoading) {
      return;
    }

    setRescheduleLoading(true);

    try {
      await rescheduleBooking(booking.id, {
        newStartTime: slot.start,
      });

      setRescheduleModal(initialRescheduleModalState);
      await fetchBookings(activeTab);
      showToast("Booking rescheduled successfully.");
    } finally {
      setRescheduleLoading(false);
    }
  }

  const emptyState =
    activeTab === "upcoming"
      ? {
          icon: <Calendar className="h-10 w-10" />,
          title: "No upcoming bookings",
          description:
            "When guests book time with you, their appointments will appear here.",
        }
      : {
          icon: null,
          title: "No past bookings",
          description: "Completed and cancelled bookings will appear here.",
        };

  return (
    <div className="relative">
      <div>
        <span className="inline-flex rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-slate-400 shadow-sm">
          Activity
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-[-0.06em] text-slate-950 sm:text-4xl">
          Bookings
        </h1>
      </div>

      <div className="mt-6">
        <div className="inline-flex rounded-full border border-slate-200 bg-white/85 p-1 shadow-sm">
          {[
            { id: "upcoming", label: "Upcoming" },
            { id: "past", label: "Past" },
          ].map((tab) => {
            const isActive = tab.id === activeTab;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={[
                  "rounded-full px-4 py-2.5 text-sm font-semibold transition-[background-color,color,transform] duration-200",
                  isActive
                    ? "bg-slate-950 text-white shadow-sm"
                    : "text-slate-500 hover:text-slate-900",
                ].join(" ")}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="app-panel rounded-[28px] px-6 py-16 text-center text-sm text-slate-500">
            Loading bookings...
          </div>
        ) : error ? (
          <div className="rounded-[24px] border border-red-200 bg-red-50 px-6 py-4 text-sm text-red-700">
            {error}
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={emptyState.icon}
            title={emptyState.title}
            description={emptyState.description}
          />
        ) : (
          <BookingsTable
            bookings={bookings}
            activeTab={activeTab}
            onCancelClick={openCancelModal}
            onRescheduleClick={openRescheduleModal}
          />
        )}
      </div>

      <Modal
        isOpen={cancelModal.isOpen}
        onClose={closeCancelModal}
        onConfirm={handleCancelConfirm}
        title="Cancel Booking"
        message={`Are you sure you want to cancel the booking with ${cancelModal.guestName}? This action cannot be undone.`}
        confirmLabel="Cancel Booking"
        confirmVariant="danger"
      />

      <RescheduleBookingModal
        booking={rescheduleModal.booking}
        isOpen={rescheduleModal.isOpen}
        onClose={closeRescheduleModal}
        onReschedule={handleReschedule}
        loading={rescheduleLoading}
      />
    </div>
  );
}
