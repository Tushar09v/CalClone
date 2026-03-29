import { Router } from "express";

import { getPublicEventType } from "../controllers/eventTypes.controller.js";

const router = Router();

router.get("/:username/:slug", getPublicEventType);

export { router as publicRouter };
export default router;
