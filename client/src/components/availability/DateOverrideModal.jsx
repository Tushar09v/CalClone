import { useEffect, useState } from "react";
import { X } from "lucide-react";

import Button from "../ui/Button";

const DEFAULT_START_TIME = "09:00";
const DEFAULT_END_TIME = "17:00";

function getInitialFormState(today) {
  return {
    date: today,
    mode: "unavailable",
    startTime: DEFAULT_START_TIME,
    endTime: DEFAULT_END_TIME,
  };
}

export default function DateOverrideModal({
  isOpen,
  onClose,
  onSubmit,
  loading,
  today,
}) {
  const [formState, setFormState] = useState(() => getInitialFormState(today));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setFormState(getInitialFormState(today));
    setError("");
  }, [isOpen, today]);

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

  if (!isOpen) {
    return null;
  }

  function handleFieldChange(field, value) {
    setFormState((currentState) => ({
      ...currentState,
      [field]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!formState.date) {
      setError("Please choose a date.");
      return;
    }

    if (formState.mode === "custom") {
      if (!formState.startTime || !formState.endTime) {
        setError("Please enter both a start and end time.");
        return;
      }

      if (formState.startTime >= formState.endTime) {
        setError("Start time must be earlier than end time.");
        return;
      }
    }

    setError("");

    try {
      await onSubmit({
        date: formState.date,
        isUnavailable: formState.mode === "unavailable",
        startTime: formState.mode === "custom" ? formState.startTime : undefined,
        endTime: formState.mode === "custom" ? formState.endTime : undefined,
      });
    } catch (_submitError) {
      // The page-level handler surfaces the API error via toast.
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/30 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={() => {
        if (!loading) {
          onClose();
        }
      }}
    >
      <div
        className="modal-transition app-panel-strong w-full max-w-md rounded-[30px] p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-950">Add Override</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Block a specific day or define custom hours for it.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Close date override modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label
              htmlFor="override-date"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Date
            </label>
            <input
              id="override-date"
              type="date"
              min={today}
              value={formState.date}
              onChange={(event) => handleFieldChange("date", event.target.value)}
              className="app-input"
              required
            />
          </div>

          <div>
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Override type
            </span>
            <div className="grid gap-3">
              <label className="flex cursor-pointer items-start gap-3 rounded-[24px] border border-slate-200 bg-white/70 px-4 py-3 transition-colors hover:border-slate-300">
                <input
                  type="radio"
                  name="override-mode"
                  checked={formState.mode === "unavailable"}
                  onChange={() => handleFieldChange("mode", "unavailable")}
                  className="mt-1 h-4 w-4 border-slate-300 text-slate-950 focus:ring-slate-400"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Block this day entirely
                  </p>
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Guests will not be able to book any time on this date.
                  </p>
                </div>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-[24px] border border-slate-200 bg-white/70 px-4 py-3 transition-colors hover:border-slate-300">
                <input
                  type="radio"
                  name="override-mode"
                  checked={formState.mode === "custom"}
                  onChange={() => handleFieldChange("mode", "custom")}
                  className="mt-1 h-4 w-4 border-slate-300 text-slate-950 focus:ring-slate-400"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Set custom hours
                  </p>
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Replace the normal schedule with a specific time window.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {formState.mode === "custom" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="override-start-time"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Start time
                </label>
                <input
                  id="override-start-time"
                  type="time"
                  value={formState.startTime}
                  onChange={(event) =>
                    handleFieldChange("startTime", event.target.value)
                  }
                  className="app-input"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="override-end-time"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  End time
                </label>
                <input
                  id="override-end-time"
                  type="time"
                  value={formState.endTime}
                  onChange={(event) =>
                    handleFieldChange("endTime", event.target.value)
                  }
                  className="app-input"
                  required
                />
              </div>
            </div>
          ) : null}

          {error ? (
            <div className="rounded-[24px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Save Override
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
