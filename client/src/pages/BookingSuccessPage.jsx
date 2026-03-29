import { format } from "date-fns";
import { Check } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";

export default function BookingSuccessPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const bookingId = searchParams.get("id");
  const guestName = searchParams.get("name") || "Guest";
  const eventName = searchParams.get("event") || "Meeting";
  const start = searchParams.get("start");
  const startDate = start ? new Date(start) : null;

  return (
    <div className="page-transition min-h-screen px-6 py-12">
      <style>
        {`
          @keyframes success-pop {
            0% {
              transform: scale(0);
              opacity: 0;
            }
            70% {
              transform: scale(1.08);
              opacity: 1;
            }
            100% {
              transform: scale(1);
              opacity: 1;
            }
          }
        `}
      </style>

      <div className="app-panel-strong mx-auto mt-20 max-w-md rounded-[32px] p-8 text-center">
        <div
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-[24px] bg-slate-950 text-white"
          style={{ animation: "success-pop 0.5s ease-out both" }}
        >
          <Check className="h-8 w-8" />
        </div>

        <h1 className="mt-6 text-2xl font-extrabold text-slate-950">
          This meeting is scheduled
        </h1>

        <div className="mt-5 rounded-[24px] border border-slate-200 bg-slate-50 p-4 text-left">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
              Event
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">{eventName}</p>
          </div>

          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
              Date and time
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {startDate ? format(startDate, "EEEE, MMMM d, yyyy 'at' h:mm a") : "-"}
            </p>
          </div>

          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
              Guest
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">{guestName}</p>
          </div>

          {bookingId ? (
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
                Confirmation
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">#{bookingId}</p>
            </div>
          ) : null}
        </div>

        <Link
          to={location.state?.backTo || "/event-types"}
          className="mt-6 inline-flex text-sm font-semibold text-slate-950 transition-colors hover:text-[var(--app-primary)]"
        >
          Book Another Time
        </Link>
      </div>
    </div>
  );
}
