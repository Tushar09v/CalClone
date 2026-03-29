import { useEffect, useRef, useState } from "react";
import { Check, Link2, Pencil, Trash2 } from "lucide-react";

const accentColors = ["#3158ff", "#111827", "#64748b", "#0f172a"];

function getAccentColor(id) {
  const numericId = Number(id);
  const colorIndex = Number.isFinite(numericId)
    ? Math.abs(numericId) % accentColors.length
    : 0;

  return accentColors[colorIndex];
}

function IconButton({ label, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-transparent text-slate-500 transition-[transform,background-color,color,border-color] duration-200 hover:-translate-y-0.5 hover:border-slate-200 hover:bg-white hover:text-slate-900"
    >
      {children}
    </button>
  );
}

export default function EventTypeCard({
  eventType,
  onEdit,
  onDelete,
  onCopyLink,
}) {
  const accentColor = getAccentColor(eventType.id);
  const username = eventType.username || "your-link";
  const [showCopyFeedback, setShowCopyFeedback] = useState(false);
  const copyFeedbackTimeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyFeedbackTimeoutRef.current) {
        window.clearTimeout(copyFeedbackTimeoutRef.current);
      }
    };
  }, []);

  async function handleCopyClick() {
    const didCopy = await onCopyLink(eventType.slug, username);

    if (!didCopy) {
      return;
    }

    setShowCopyFeedback(true);

    if (copyFeedbackTimeoutRef.current) {
      window.clearTimeout(copyFeedbackTimeoutRef.current);
    }

    copyFeedbackTimeoutRef.current = window.setTimeout(() => {
      setShowCopyFeedback(false);
    }, 2000);
  }

  return (
    <div className="app-panel app-card-hover flex items-center justify-between rounded-[28px] px-5 py-4">
      <div
        className="h-12 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: accentColor }}
        aria-hidden="true"
      />

      <div className="ml-4 min-w-0 flex-1">
        <div className="flex items-center gap-3">
          <h2 className="truncate text-base font-extrabold text-slate-950">
            {eventType.title}
          </h2>
          <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">
            ⏱ {eventType.duration} mins
          </span>
        </div>
        <p className="mt-1 truncate text-sm text-slate-500">
          /{username}/{eventType.slug}
        </p>
      </div>

      <div className="ml-4 flex items-center gap-1">
        <div className="relative">
          <IconButton
            label={`Copy link for ${eventType.title}`}
            onClick={handleCopyClick}
          >
            {showCopyFeedback ? (
              <Check className="h-4 w-4 text-emerald-600" />
            ) : (
              <Link2 className="h-4 w-4" />
            )}
          </IconButton>
          {showCopyFeedback ? (
            <div className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white shadow-lg">
              Link copied!
            </div>
          ) : null}
        </div>
        <IconButton label={`Edit ${eventType.title}`} onClick={() => onEdit(eventType)}>
          <Pencil className="h-4 w-4" />
        </IconButton>
        <IconButton
          label={`Delete ${eventType.title}`}
          onClick={() => onDelete(eventType)}
        >
          <Trash2 className="h-4 w-4" />
        </IconButton>
      </div>
    </div>
  );
}
