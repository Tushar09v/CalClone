import prisma from "../lib/prisma.js";

const DAY_ORDER = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];
const DAY_SET = new Set(DAY_ORDER);
const DAY_INDEX = new Map(DAY_ORDER.map((day, index) => [day, index]));
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function sendValidationError(res, message) {
  return res.status(400).json({
    error: "VALIDATION_ERROR",
    message,
  });
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim() !== "";
}

function isValidTime(value) {
  return typeof value === "string" && TIME_REGEX.test(value);
}

function parseDateOnlyString(value) {
  if (typeof value !== "string" || value !== value.trim() || !DATE_REGEX.test(value)) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

function formatDateOnly(date) {
  return date.toISOString().slice(0, 10);
}

function getTodayUtcStart() {
  const now = new Date();

  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
}

function serializeDateOverride(dateOverride) {
  return {
    id: dateOverride.id,
    date: formatDateOnly(dateOverride.date),
    isUnavailable: dateOverride.isUnavailable,
    startTime: dateOverride.startTime,
    endTime: dateOverride.endTime,
  };
}

function normalizeSchedule(schedule) {
  if (!Array.isArray(schedule)) {
    return {
      error: "Schedule is required and must contain exactly 7 entries.",
    };
  }

  if (schedule.length !== DAY_ORDER.length) {
    return {
      error: "Schedule must contain exactly 7 entries.",
    };
  }

  const seenDays = new Set();
  const normalizedEntries = [];

  for (let index = 0; index < schedule.length; index += 1) {
    const entry = schedule[index];

    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      return {
        error: `Schedule entry at index ${index} must be an object.`,
      };
    }

    const { day, isEnabled, startTime, endTime } = entry;

    if (!DAY_SET.has(day)) {
      return {
        error: `Schedule entry at index ${index} has an invalid day. Expected one of: ${DAY_ORDER.join(", ")}.`,
      };
    }

    if (seenDays.has(day)) {
      return {
        error: `Schedule contains duplicate entries for ${day}.`,
      };
    }

    if (typeof isEnabled !== "boolean") {
      return {
        error: `Schedule entry for ${day} must include isEnabled as a boolean.`,
      };
    }

    if (isEnabled) {
      if (!isValidTime(startTime)) {
        return {
          error: `Enabled schedule entry for ${day} must include startTime in HH:MM format.`,
        };
      }

      if (!isValidTime(endTime)) {
        return {
          error: `Enabled schedule entry for ${day} must include endTime in HH:MM format.`,
        };
      }

      if (startTime >= endTime) {
        return {
          error: `Enabled schedule entry for ${day} must have startTime earlier than endTime.`,
        };
      }
    }

    seenDays.add(day);
    normalizedEntries.push({
      day,
      isEnabled,
      startTime: isEnabled ? startTime : null,
      endTime: isEnabled ? endTime : null,
    });
  }

  if (seenDays.size !== DAY_ORDER.length) {
    return {
      error: "Schedule must include each weekday exactly once.",
    };
  }

  normalizedEntries.sort(
    (left, right) => DAY_INDEX.get(left.day) - DAY_INDEX.get(right.day)
  );

  return {
    value: normalizedEntries,
  };
}

export async function getAvailability(req, res, next) {
  try {
    const userId = req.user.id;

    const rows = await prisma.availability.findMany({
      where: {
        userId,
        day: {
          in: DAY_ORDER,
        },
      },
    });

    const schedule = [...rows].sort(
      (left, right) => DAY_INDEX.get(left.day) - DAY_INDEX.get(right.day)
    );

    return res.status(200).json({
      timezone: schedule[0]?.timezone ?? null,
      schedule,
    });
  } catch (error) {
    return next(error);
  }
}

export async function saveAvailability(req, res, next) {
  try {
    const userId = req.user.id;
    const { timezone, schedule } = req.body ?? {};

    if (!isNonEmptyString(timezone)) {
      return sendValidationError(
        res,
        "Timezone is required and must be a non-empty string."
      );
    }

    const normalizedSchedule = normalizeSchedule(schedule);

    if (normalizedSchedule.error) {
      return sendValidationError(res, normalizedSchedule.error);
    }

    const trimmedTimezone = timezone.trim();
    const operations = normalizedSchedule.value.map((entry) =>
      prisma.availability.upsert({
        where: {
          userId_day: {
            userId,
            day: entry.day,
          },
        },
        update: {
          timezone: trimmedTimezone,
          isEnabled: entry.isEnabled,
          startTime: entry.startTime,
          endTime: entry.endTime,
        },
        create: {
          userId,
          timezone: trimmedTimezone,
          day: entry.day,
          isEnabled: entry.isEnabled,
          startTime: entry.startTime,
          endTime: entry.endTime,
        },
      })
    );

    await prisma.$transaction(operations);

    return res.status(200).json({
      message: "Availability updated successfully.",
      timezone: trimmedTimezone,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getDateOverrides(req, res, next) {
  try {
    const userId = req.user.id;
    const dateOverrides = await prisma.dateOverride.findMany({
      where: {
        userId,
      },
      orderBy: {
        date: "asc",
      },
    });

    return res.status(200).json({
      dateOverrides: dateOverrides.map(serializeDateOverride),
    });
  } catch (error) {
    return next(error);
  }
}

export async function createDateOverride(req, res, next) {
  try {
    const userId = req.user.id;
    const {
      date,
      isUnavailable,
      startTime,
      endTime,
    } = req.body ?? {};
    const parsedDate = parseDateOnlyString(date);

    if (!parsedDate) {
      return sendValidationError(
        res,
        "date is required and must be a valid YYYY-MM-DD string."
      );
    }

    if (parsedDate.getTime() < getTodayUtcStart().getTime()) {
      return sendValidationError(res, "date must be today or in the future.");
    }

    if (typeof isUnavailable !== "boolean") {
      return sendValidationError(
        res,
        "isUnavailable is required and must be a boolean."
      );
    }

    if (!isUnavailable) {
      if (!isValidTime(startTime) || !isValidTime(endTime)) {
        return sendValidationError(
          res,
          "startTime and endTime are required in HH:MM format when setting custom hours."
        );
      }

      if (startTime >= endTime) {
        return sendValidationError(
          res,
          "startTime must be earlier than endTime when setting custom hours."
        );
      }
    }

    const dateOverride = await prisma.dateOverride.upsert({
      where: {
        userId_date: {
          userId,
          date: parsedDate,
        },
      },
      update: {
        isUnavailable,
        startTime: isUnavailable ? null : startTime,
        endTime: isUnavailable ? null : endTime,
      },
      create: {
        userId,
        date: parsedDate,
        isUnavailable,
        startTime: isUnavailable ? null : startTime,
        endTime: isUnavailable ? null : endTime,
      },
    });

    return res.status(201).json({
      dateOverride: serializeDateOverride(dateOverride),
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteDateOverride(req, res, next) {
  try {
    const userId = req.user.id;
    const overrideId = Number.parseInt(req.params.id, 10);

    if (!Number.isInteger(overrideId) || overrideId <= 0) {
      return res.status(404).json({
        error: "DATE_OVERRIDE_NOT_FOUND",
        message: "Date override not found.",
      });
    }

    const deleteResult = await prisma.dateOverride.deleteMany({
      where: {
        id: overrideId,
        userId,
      },
    });

    if (deleteResult.count === 0) {
      return res.status(404).json({
        error: "DATE_OVERRIDE_NOT_FOUND",
        message: "Date override not found.",
      });
    }

    return res.status(200).json({
      message: "Date override deleted successfully.",
      id: overrideId,
    });
  } catch (error) {
    return next(error);
  }
}

export default {
  createDateOverride,
  deleteDateOverride,
  getDateOverrides,
  getAvailability,
  saveAvailability,
};
