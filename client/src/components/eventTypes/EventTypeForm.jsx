import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { slugify } from "../../lib/slugify";
import { useAuth } from "../../context/AuthContext";
import Button from "../ui/Button";

const durationOptions = [15, 30, 45, 60, 90, 120];
const bufferOptions = [0, 5, 10, 15, 30];

function getInitialValues(editingEventType) {
  return {
    title: editingEventType?.title || "",
    description: editingEventType?.description || "",
    duration: String(editingEventType?.duration || 30),
    slug: editingEventType?.slug || "",
    bufferTime: String(editingEventType?.bufferTime || 0),
  };
}

function validateForm(values) {
  const nextErrors = {};

  if (!values.title.trim()) {
    nextErrors.title = "Title is required.";
  } else if (values.title.trim().length > 100) {
    nextErrors.title = "Title must be 100 characters or fewer.";
  }

  if (values.description.length > 500) {
    nextErrors.description = "Description must be 500 characters or fewer.";
  }

  if (!values.slug.trim()) {
    nextErrors.slug = "URL slug is required.";
  } else if (values.slug.length > 100) {
    nextErrors.slug = "URL slug must be 100 characters or fewer.";
  } else if (slugify(values.slug) !== values.slug) {
    nextErrors.slug = "Use only lowercase letters, numbers, and hyphens.";
  }

  return nextErrors;
}

function FieldError({ message }) {
  if (!message) {
    return null;
  }

  return <p className="mt-1.5 text-xs font-medium text-red-600">{message}</p>;
}

export default function EventTypeForm({
  isOpen,
  onClose,
  onSubmit,
  editingEventType,
}) {
  const [values, setValues] = useState(getInitialValues(editingEventType));
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasManuallyEditedSlug, setHasManuallyEditedSlug] = useState(
    Boolean(editingEventType?.slug)
  );
  const titleInputRef = useRef(null);
  const { user } = useAuth();

  const bookingLinkPreviewBase = useMemo(
    () => `${window.location.origin}/${user?.username || "your-username"}`,
    [user?.username]
  );
  const isEditMode = Boolean(editingEventType);
  const hasEditedExistingSlug =
    isEditMode && values.slug !== (editingEventType?.slug || "");

  useEffect(() => {
    setValues(getInitialValues(editingEventType));
    setErrors({});
    setIsSubmitting(false);
    setHasManuallyEditedSlug(Boolean(editingEventType?.slug));
  }, [editingEventType, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const frameId = window.requestAnimationFrame(() => {
      titleInputRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  function handleChange(event) {
    const { name, value } = event.target;

    setValues((currentValues) => {
      const nextValues = {
        ...currentValues,
        [name]: value,
      };

      if (name === "title" && !hasManuallyEditedSlug) {
        nextValues.slug = slugify(value);
      }

      if (name === "slug") {
        nextValues.slug = slugify(value);
      }

      return nextValues;
    });

    setErrors((currentErrors) => ({
      ...currentErrors,
      [name]: undefined,
    }));

    if (name === "slug") {
      setHasManuallyEditedSlug(true);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = validateForm(values);

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      await onSubmit({
        title: values.title.trim(),
        description: values.description.trim(),
        duration: Number(values.duration),
        slug: values.slug.trim(),
        bufferTime: Number(values.bufferTime),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputBaseClassName = "app-input mt-1.5 w-full";

  if (!isOpen) {
    return null;
  }

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-[100] bg-slate-950/22 backdrop-blur-[3px] transition-opacity duration-300"
        onClick={onClose}
        aria-hidden="false"
      />

      <aside
        className="app-panel-strong fixed inset-y-0 right-0 z-[110] flex min-h-0 flex-col overflow-hidden rounded-none border-y-0 border-r-0 shadow-[0_24px_80px_rgba(15,23,42,0.18)]"
        style={{ width: "min(560px, calc(100vw - 16px))" }}
        aria-hidden="false"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <h2 className="text-xl font-extrabold text-slate-950">
              {isEditMode ? "Edit Event Type" : "Create Event Type"}
            </h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Configure how this booking appears to invitees.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close panel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
          onSubmit={handleSubmit}
        >
          <div
            className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain px-6 py-6 [scrollbar-gutter:stable] touch-pan-y"
            style={{ WebkitOverflowScrolling: "touch" }}
            onWheelCapture={(event) => event.stopPropagation()}
            onTouchMoveCapture={(event) => event.stopPropagation()}
          >
            <div className="grid gap-5">
              <div>
                <label
                  htmlFor="title"
                  className="text-sm font-semibold text-slate-700"
                >
                  Title
                </label>
                <input
                  id="title"
                  name="title"
                  type="text"
                  maxLength={100}
                  ref={titleInputRef}
                  value={values.title}
                  onChange={handleChange}
                  className={[
                    inputBaseClassName,
                    errors.title
                      ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
                      : "",
                  ].join(" ")}
                  placeholder="30 Minute Meeting"
                />
                <FieldError message={errors.title} />
              </div>

              <div>
                <label
                  htmlFor="description"
                  className="text-sm font-semibold text-slate-700"
                >
                  Description
                </label>
                <textarea
                  id="description"
                  name="description"
                  rows={4}
                  maxLength={500}
                  value={values.description}
                  onChange={handleChange}
                  className={[
                    inputBaseClassName,
                    "min-h-28 resize-none py-3",
                    errors.description
                      ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
                      : "",
                  ].join(" ")}
                  placeholder="Add context or preparation details for this meeting."
                />
                <FieldError message={errors.description} />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="duration"
                    className="text-sm font-semibold text-slate-700"
                  >
                    Duration
                  </label>
                  <select
                    id="duration"
                    name="duration"
                    value={values.duration}
                    onChange={handleChange}
                    className={[inputBaseClassName, "bg-white"].join(" ")}
                  >
                    {durationOptions.map((option) => (
                      <option key={option} value={option}>
                        {option} minutes
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="bufferTime"
                    className="text-sm font-semibold text-slate-700"
                  >
                    Buffer Time
                  </label>
                  <select
                    id="bufferTime"
                    name="bufferTime"
                    value={values.bufferTime}
                    onChange={handleChange}
                    className={[inputBaseClassName, "bg-white"].join(" ")}
                  >
                    {bufferOptions.map((option) => (
                      <option key={option} value={option}>
                        {option === 0 ? "None" : `${option} minutes`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="slug"
                  className="text-sm font-semibold text-slate-700"
                >
                  URL Slug
                </label>
                <input
                  id="slug"
                  name="slug"
                  type="text"
                  maxLength={100}
                  value={values.slug}
                  onChange={handleChange}
                  className={[
                    inputBaseClassName,
                    errors.slug
                      ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
                      : "",
                  ].join(" ")}
                  placeholder="30-minute-meeting"
                />
                <p className="mt-2 text-xs text-slate-500">
                  Your booking link: {bookingLinkPreviewBase}/
                  {values.slug || "your-slug"}
                </p>
                {!isEditMode ? (
                  <p className="mt-1 text-xs text-slate-500">
                    {hasManuallyEditedSlug
                      ? "This slug was edited manually and will no longer update from the title."
                      : "This slug updates automatically from the title until you edit it manually."}
                  </p>
                ) : null}
                {hasEditedExistingSlug ? (
                  <div className="mt-3 rounded-[20px] border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                    Changing the slug will break any existing links to this
                    event type.
                  </div>
                ) : null}
                <FieldError message={errors.slug} />
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-3 border-t border-slate-200 bg-white/88 px-6 py-4 backdrop-blur-xl">
            <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEditMode ? "Save Changes" : "Create"}
            </Button>
          </div>
        </form>
      </aside>
    </>,
    document.body
  );
}
