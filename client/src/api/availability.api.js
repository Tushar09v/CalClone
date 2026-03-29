import api from "./axios";

export function getAvailability() {
  return api.get("/availability");
}

export function saveAvailability(data) {
  return api.put("/availability", data);
}

export function getDateOverrides() {
  return api.get("/availability/date-overrides");
}

export function createDateOverride(data) {
  return api.post("/availability/date-overrides", data);
}

export function deleteDateOverride(id) {
  return api.delete(`/availability/date-overrides/${id}`);
}

export function getSlots(eventTypeId, date) {
  return api.get("/bookings/slots", {
    params: {
      eventTypeId,
      date,
    },
  });
}
