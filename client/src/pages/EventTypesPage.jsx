import { useCallback, useEffect, useState } from "react";
import { LayoutGrid } from "lucide-react";

import {
  createEventType,
  deleteEventType,
  getAllEventTypes,
  updateEventType,
} from "../api/eventTypes.api";
import EventTypeCard from "../components/eventTypes/EventTypeCard";
import EventTypeForm from "../components/eventTypes/EventTypeForm";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import Modal from "../components/ui/Modal";
import Skeleton from "../components/ui/Skeleton";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

function extractEventTypes(response) {
  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.data?.eventTypes)) {
    return response.data.eventTypes;
  }

  return [];
}

function EventTypeCardSkeleton() {
  return (
    <div className="app-panel flex items-center justify-between rounded-[28px] px-5 py-4">
      <Skeleton className="h-10 w-1 shrink-0 rounded-full" />

      <div className="ml-4 flex-1 space-y-3">
        <div className="flex items-center gap-3">
          <Skeleton className="h-4 w-40 max-w-full" />
          <Skeleton className="h-4 w-16" />
        </div>
        <Skeleton className="h-3 w-52 max-w-full" />
      </div>

      <div className="ml-4 flex items-center gap-2">
        <Skeleton className="h-8 w-8 rounded-md" />
        <Skeleton className="h-8 w-8 rounded-md" />
        <Skeleton className="h-8 w-8 rounded-md" />
      </div>
    </div>
  );
}

export default function EventTypesPage() {
  const [eventTypes, setEventTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingEventType, setEditingEventType] = useState(null);
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    eventTypeId: null,
    eventTypeTitle: "",
  });

  const { showToast } = useToast();
  const { user } = useAuth();

  const fetchEventTypes = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await getAllEventTypes();
      setEventTypes(extractEventTypes(response));
    } catch (fetchError) {
      setError(fetchError?.message || "Failed to load event types.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEventTypes();
  }, [fetchEventTypes]);

  function openCreateForm() {
    setEditingEventType(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingEventType(null);
  }

  async function handleCreate(formData) {
    try {
      await createEventType(formData);
      await fetchEventTypes();
      closeForm();
      showToast("Event type created successfully.");
    } catch (createError) {
      showToast(createError?.message || "Failed to create event type.", "error");
      throw createError;
    }
  }

  function handleEdit(eventType) {
    setEditingEventType(eventType);
    setShowForm(true);
  }

  async function handleUpdate(id, formData) {
    try {
      await updateEventType(id, formData);
      await fetchEventTypes();
      closeForm();
      showToast("Event type updated successfully.");
    } catch (updateError) {
      showToast(updateError?.message || "Failed to update event type.", "error");
      throw updateError;
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteModal.eventTypeId) {
      return;
    }

    try {
      await deleteEventType(deleteModal.eventTypeId);
      await fetchEventTypes();
      setDeleteModal({
        isOpen: false,
        eventTypeId: null,
        eventTypeTitle: "",
      });
      showToast("Event type deleted successfully.");
    } catch (deleteError) {
      showToast(deleteError?.message || "Failed to delete event type.", "error");
    }
  }

  async function handleCopyLink(slug, username = user?.username) {
    if (!username) {
      showToast("Your account username is unavailable.", "error");
      return false;
    }

    const bookingUrl = `${window.location.origin}/${username}/${slug}`;

    try {
      await navigator.clipboard.writeText(bookingUrl);
      return true;
    } catch (copyError) {
      showToast("Failed to copy booking link.", "error");
      return false;
    }
  }

  async function handleSubmit(formData) {
    if (editingEventType) {
      await handleUpdate(editingEventType.id, formData);
      return;
    }

    await handleCreate(formData);
  }

  function openDeleteModal(eventType) {
    setDeleteModal({
      isOpen: true,
      eventTypeId: eventType.id,
      eventTypeTitle: eventType.title,
    });
  }

  return (
    <div className="relative">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-slate-400 shadow-sm">
            Scheduling
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-[-0.06em] text-slate-950 sm:text-4xl">
            Event Types
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Create and manage booking pages for the meetings you offer.
          </p>
        </div>
        <Button
          onClick={openCreateForm}
          className="bg-black text-white hover:bg-black"
        >
          New Event Type
        </Button>
      </div>

      <div className="mt-8">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <EventTypeCardSkeleton key={index} />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-[24px] border border-red-200 bg-red-50 px-6 py-4 text-sm text-red-700">
            {error}
          </div>
        ) : eventTypes.length === 0 ? (
          <EmptyState
            icon={<LayoutGrid className="h-10 w-10" />}
            title="No event types yet"
            description="Create your first event type to start accepting bookings."
            action={<Button onClick={openCreateForm}>New Event Type</Button>}
          />
        ) : (
          <div className="space-y-3">
            {eventTypes.map((eventType) => (
              <EventTypeCard
                key={eventType.id}
                eventType={eventType}
                onEdit={handleEdit}
                onDelete={openDeleteModal}
                onCopyLink={handleCopyLink}
              />
            ))}
          </div>
        )}
      </div>

      <EventTypeForm
        isOpen={showForm}
        onClose={closeForm}
        onSubmit={handleSubmit}
        editingEventType={editingEventType}
      />

      <Modal
        isOpen={deleteModal.isOpen}
        onClose={() =>
          setDeleteModal({
            isOpen: false,
            eventTypeId: null,
            eventTypeTitle: "",
          })
        }
        onConfirm={handleDeleteConfirm}
        title="Delete Event Type"
        message={`Are you sure you want to delete "${deleteModal.eventTypeTitle}"? This action cannot be undone.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
