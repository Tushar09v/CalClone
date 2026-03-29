import { Router } from "express";

import {
  createDateOverride,
  deleteDateOverride,
  getDateOverrides,
  getAvailability,
  saveAvailability,
} from "../controllers/availability.controller.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);
router.get("/", getAvailability);
router.put("/", saveAvailability);
router.get("/date-overrides", getDateOverrides);
router.post("/date-overrides", createDateOverride);
router.delete("/date-overrides/:id", deleteDateOverride);

export { router as availabilityRouter };
export default router;
