import { generateSlots } from "../lib/slotGenerator.js";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const POSITIVE_INTEGER_REGEX = /^[1-9]\d*$/;

function sendValidationError(res, message) {
  return res.status(400).json({
    error: "VALIDATION_ERROR",
    message,
  });
}

function parseEventTypeId(value) {
  if (typeof value !== "string" || !POSITIVE_INTEGER_REGEX.test(value.trim())) {
    return null;
  }

  const eventTypeId = Number.parseInt(value.trim(), 10);

  return Number.isInteger(eventTypeId) && eventTypeId > 0 ? eventTypeId : null;
}

function isValidDateString(value) {
  if (typeof value !== "string" || value !== value.trim() || !DATE_REGEX.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));

  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

export async function getSlots(req, res, next) {
  try {
    const eventTypeId = parseEventTypeId(req.query.eventTypeId);
    const { date } = req.query;

    if (!eventTypeId) {
      return sendValidationError(
        res,
        "eventTypeId is required and must be a positive integer."
      );
    }

    if (!isValidDateString(date)) {
      return sendValidationError(
        res,
        "date is required and must be a valid YYYY-MM-DD string."
      );
    }

    const slots = await generateSlots({ eventTypeId, date });

    return res.status(200).json({
      date,
      hostTimezone: slots.hostTimezone ?? "UTC",
      slots,
    });
  } catch (error) {
    return next(error);
  }
}

export default {
  getSlots,
};
