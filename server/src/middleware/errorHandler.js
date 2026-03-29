import ConflictError from "../lib/ConflictError.js";

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ConflictError) {
    return res.status(409).json({
      error: err.code,
      message: err.message,
    });
  }

  const statusCode = Number.isInteger(err?.statusCode) ? err.statusCode : 500;
  const isProduction = process.env.NODE_ENV === "production";
  const message =
    err?.message && statusCode < 500
      ? err.message
      : err?.message || "Something went wrong.";

  const payload = {
    error: statusCode >= 500 ? "INTERNAL_ERROR" : err?.code || "REQUEST_ERROR",
    message,
  };

  if (!isProduction && err?.stack) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
}
