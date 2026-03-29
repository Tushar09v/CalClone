import "dotenv/config";
import cors from "cors";
import express from "express";

import prisma from "./lib/prisma.js";
import { validateEnv } from "./lib/validateEnv.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { requestLogger } from "./middleware/logger.js";
import { sanitizeRequestBody } from "./middleware/sanitize.js";
import { availabilityRouter } from "./routes/availability.routes.js";
import { authRouter } from "./routes/auth.routes.js";
import { bookingsRouter } from "./routes/bookings.routes.js";
import { eventTypesRouter } from "./routes/eventTypes.routes.js";
import { publicRouter } from "./routes/public.routes.js";
import { slotsRouter } from "./routes/slots.routes.js";

validateEnv();

const app = express();
const port = Number(process.env.PORT);
const clientOrigin = process.env.CLIENT_ORIGIN;
const isProduction = process.env.NODE_ENV === "production";
const allowedOrigins = isProduction
  ? new Set([clientOrigin])
  : new Set(["http://localhost:5173", "http://127.0.0.1:5173"]);

app.use(requestLogger);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(sanitizeRequestBody);

app.get("/api/health", async (_req, res) => {
  const healthSnapshot = {
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  };

  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      ...healthSnapshot,
      database: "connected",
    });
  } catch (_error) {
    res.status(503).json({
      ...healthSnapshot,
      database: "error",
    });
  }
});

app.use("/api/auth", authRouter);
app.use("/api/event-types", eventTypesRouter);
app.use("/api/availability", availabilityRouter);
app.use("/api/bookings/slots", slotsRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api/public", publicRouter);

app.use(errorHandler);

if (process.env.NODE_ENV !== "test") {
  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
}

export { app };
export default app;
