import api from "./axios";

export function getCurrentUser() {
  return api.get("/auth/me");
}

export function login(data) {
  return api.post("/auth/login", data);
}

export function register(data) {
  return api.post("/auth/register", data);
}

export function logout() {
  return api.post("/auth/logout");
}
