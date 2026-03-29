import { ChevronRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

const segmentLabels = {
  "event-types": "Event Types",
  availability: "Availability",
  bookings: "Bookings",
  booking: "Booking",
  success: "Success",
  login: "Sign In",
  register: "Create Account",
};

function formatSegment(segment) {
  if (segmentLabels[segment]) {
    return segmentLabels[segment];
  }

  return segment
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export default function Breadcrumbs({ compact = false }) {
  const location = useLocation();
  const segments = location.pathname.split("/").filter(Boolean);

  const items = [
    { label: "Workspace", to: "/event-types" },
    ...segments.map((segment, index) => ({
      label: formatSegment(segment),
      to: `/${segments.slice(0, index + 1).join("/")}`,
    })),
  ];

  const displayItems =
    compact && items.length > 2 ? items.slice(items.length - 2) : items;

  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-sm">
      {displayItems.map((item, index) => {
        const isLast = index === displayItems.length - 1;

        return (
          <div key={item.to} className="flex min-w-0 items-center gap-1">
            {index > 0 ? (
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300" />
            ) : null}

            {isLast ? (
              <span className="truncate font-semibold text-slate-900">
                {item.label}
              </span>
            ) : (
              <Link
                to={item.to}
                className="truncate rounded-full px-2 py-1 text-slate-500 transition-colors hover:bg-white hover:text-slate-900"
              >
                {item.label}
              </Link>
            )}
          </div>
        );
      })}
    </nav>
  );
}
