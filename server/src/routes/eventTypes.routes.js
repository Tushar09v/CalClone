import { Router } from "express";

import {
  createEventType,
  deleteEventType,
  getAllEventTypes,
  getEventTypeById,
  updateEventType,
} from "../controllers/eventTypes.controller.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);
router.get("/", getAllEventTypes);
router.post("/", createEventType);
router.get("/:id", getEventTypeById);
router.put("/:id", updateEventType);
router.delete("/:id", deleteEventType);

export { router as eventTypesRouter };
export default router;
