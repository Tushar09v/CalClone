import { addMinutes, parse } from "date-fns";
import { fromZonedTime } from "date-fns-tz";

import prisma from "./prisma.js";

const WEEKDAY_NAMES = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
];
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function createHttpError(statusCode, code, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

function attachHostTimezone(slots, hostTimezone) {
  Object.defineProperty(slots, "hostTimezone", {
    value: hostTimezone,
    enumerable: false,
    configurable: false,
    writable: false,
  });

  return slots;
}

function parseDateString(date) {
  if (typeof date !== "string" || !DATE_REGEX.test(date)) {
    throw createHttpError(
      400,
      "VALIDATION_ERROR",
      "date must be a valid YYYY-MM-DD string."
    );
  }

  const [year, month, day] = date.split("-").map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));

  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    throw createHttpError(
      400,
      "VALIDATION_ERROR",
      "date must be a valid YYYY-MM-DD string."
    );
  }

  return {
    year,
    month,
    day,
    utcDate,
  };
}

function getWeekdayName(date) {
  return WEEKDAY_NAMES[date.getUTCDay()];
}

function convertLocalTimeToUtc(date, time, timezone) {
  const localDateTime = parse(`${date} ${time}`, "yyyy-MM-dd HH:mm", new Date());

  if (Number.isNaN(localDateTime.getTime())) {
    throw createHttpError(
      500,
      "SLOT_GENERATION_ERROR",
      "Unable to parse availability window."
    );
  }

  return fromZonedTime(localDateTime, timezone);
}

function toIsoSlot(slotStart, slotEnd) {
  return {
    start: slotStart.toISOString(),
    end: slotEnd.toISOString(),
  };
}

export async function generateSlots({ eventTypeId, date }) {
  if (!Number.isInteger(eventTypeId) || eventTypeId <= 0) {
    throw createHttpError(
      400,
      "VALIDATION_ERROR",
      "eventTypeId must be a positive integer."
    );
  }

  const parsedDate = parseDateString(date);
  const eventType = await prisma.eventType.findUnique({
    where: {
      id: eventTypeId,
    },
    select: {
      id: true,
      userId: true,
      duration: true,
      bufferTime: true,
      isActive: true,
    },
  });

  if (!eventType || !eventType.isActive) {
    throw createHttpError(404, "NOT_FOUND", "Event type not found.");
  }

  const weekday = getWeekdayName(parsedDate.utcDate);

  const [weeklyAvailability, dateOverride] = await Promise.all([
    prisma.availability.findUnique({
      where: {
        userId_day: {
          userId: eventType.userId,
          day: weekday,
        },
      },
      select: {
        isEnabled: true,
        startTime: true,
        endTime: true,
        timezone: true,
      },
    }),
    prisma.dateOverride.findUnique({
      where: {
        userId_date: {
          userId: eventType.userId,
          date: parsedDate.utcDate,
        },
      },
      select: {
        isUnavailable: true,
        startTime: true,
        endTime: true,
      },
    }),
  ]);

  const hostTimezone = weeklyAvailability?.timezone ?? "UTC";

  if (dateOverride?.isUnavailable) {
    return attachHostTimezone([], hostTimezone);
  }

  const overrideMakesDayAvailable =
    Boolean(dateOverride?.startTime) && Boolean(dateOverride?.endTime);
  const isEnabled = overrideMakesDayAvailable
    ? true
    : Boolean(weeklyAvailability?.isEnabled);
  const windowStartTime = overrideMakesDayAvailable
    ? dateOverride.startTime
    : weeklyAvailability?.startTime;
  const windowEndTime = overrideMakesDayAvailable
    ? dateOverride.endTime
    : weeklyAvailability?.endTime;

  if (!isEnabled || !windowStartTime || !windowEndTime) {
    return attachHostTimezone([], hostTimezone);
  }

  const windowStart = convertLocalTimeToUtc(
    date,
    windowStartTime,
    hostTimezone
  );
  const windowEnd = convertLocalTimeToUtc(date, windowEndTime, hostTimezone);

  if (windowStart.getTime() >= windowEnd.getTime()) {
    return attachHostTimezone([], hostTimezone);
  }

  const durationMinutes = eventType.duration;
  const stepMinutes = eventType.duration + eventType.bufferTime;

  if (
    !Number.isInteger(durationMinutes) ||
    durationMinutes <= 0 ||
    !Number.isInteger(stepMinutes) ||
    stepMinutes <= 0
  ) {
    throw createHttpError(
      500,
      "SLOT_GENERATION_ERROR",
      "Event type has an invalid duration or buffer configuration."
    );
  }

  const now = Date.now();
  const candidateSlots = [];

  for (
    let slotStart = new Date(windowStart);
    slotStart.getTime() < windowEnd.getTime();
    slotStart = addMinutes(slotStart, stepMinutes)
  ) {
    const slotEnd = addMinutes(slotStart, durationMinutes);

    if (slotEnd.getTime() > windowEnd.getTime()) {
      break;
    }

    if (slotStart.getTime() < now) {
      continue;
    }

    candidateSlots.push({
      start: new Date(slotStart),
      end: slotEnd,
    });
  }

  if (candidateSlots.length === 0) {
    return attachHostTimezone([], hostTimezone);
  }

  const bookings = await prisma.booking.findMany({
    where: {
      eventTypeId,
      status: "confirmed",
      startTime: {
        gte: windowStart,
        lte: windowEnd,
      },
    },
    select: {
      startTime: true,
    },
  });

  const bookedStartTimes = new Set(
    bookings.map((booking) => booking.startTime.toISOString())
  );
  const availableSlots = candidateSlots
    .filter((slot) => !bookedStartTimes.has(slot.start.toISOString()))
    .map((slot) => toIsoSlot(slot.start, slot.end));

  return attachHostTimezone(availableSlots, hostTimezone);
}

export default generateSlots;
