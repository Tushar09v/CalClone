import rateLimit from "express-rate-limit";

export const bookingsCreateRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "TOO_MANY_REQUESTS",
    message: "Please slow down.",
  },
});

export default bookingsCreateRateLimiter;
