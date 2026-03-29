import { Router } from "express";

import {
  cancelBooking,
  createBooking,
  getAllBookings,
  rescheduleBooking,
} from "../controllers/bookings.controller.js";
import { bookingsCreateRateLimiter } from "../middleware/bookingRateLimit.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/", requireAuth, getAllBookings);
router.post("/", bookingsCreateRateLimiter, createBooking);
router.patch("/:id/reschedule", requireAuth, rescheduleBooking);
router.patch("/:id/cancel", requireAuth, cancelBooking);

export { router as bookingsRouter };
export default router;
