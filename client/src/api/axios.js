import axios from "axios";

const GENERIC_ERROR_MESSAGE = "Something went wrong. Please try again.";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const responseMessage = error?.response?.data?.message;
    const fallbackMessage =
      typeof error?.message === "string" && error.message.trim() !== ""
        ? error.message
        : GENERIC_ERROR_MESSAGE;

    error.message =
      status === 500
        ? GENERIC_ERROR_MESSAGE
        : responseMessage ||
          (status === 401 ? "You do not have access to this resource." : fallbackMessage);

    if (status === 409) {
      error.code = error?.response?.data?.error || error.code;
    }

    return Promise.reject(error);
  }
);

export default api;
