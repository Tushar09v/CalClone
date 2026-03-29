import api from "./axios";

export function getAllBookings(filter) {
  return api.get("/bookings", {
    params: filter,
  });
}

export function createBooking(data) {
  return api.post("/bookings", data);
}

export function cancelBooking(id) {
  return api.patch(`/bookings/${id}/cancel`);
}

export function rescheduleBooking(id, data) {
  return api.patch(`/bookings/${id}/reschedule`, data);
}
