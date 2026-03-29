import api from "./axios";

export function getAllEventTypes() {
  return api.get("/event-types");
}

export function getEventTypeById(id) {
  return api.get(`/event-types/${id}`);
}

export function createEventType(data) {
  return api.post("/event-types", data);
}

export function updateEventType(id, data) {
  return api.put(`/event-types/${id}`, data);
}

export function deleteEventType(id) {
  return api.delete(`/event-types/${id}`);
}

export function getPublicEventType(username, slug) {
  return api.get(`/public/${username}/${slug}`);
}
