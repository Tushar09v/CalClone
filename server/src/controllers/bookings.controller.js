import { Prisma } from "@prisma/client";

import prisma from "../lib/prisma.js";
import ConflictError from "../lib/ConflictError.js";
import {
  sendBookingConfirmationEmail,
  sendCancellationEmail,
} from "../lib/emailService.js";

const EMAIL_REGEX = /^[^\s@]+\@[^\s@]+\.[^\s@]+$/i;
const ISO_UTC_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?Z$/;
const BOOKING_FILTERS = new Set(["upcoming", "past"]);

function sendValidationError(res, message) {
  return res.status(400).json({
    error: "VALIDATION_ERROR",
    message,
  });
}

function sendNotFound(res, error, message) {
  return res.status(404).json({
    error,
    message,
  });
}

function createHttpError(statusCode, code, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

function parseBookingId(idParam) {
  const bookingId = Number.parseInt(idParam, 10);

  return Number.isInteger(bookingId) && bookingId > 0 ? bookingId : null;
}

function parseUtcIsoString(value) {
  if (typeof value !== "string" || value !== value.trim()) {
    return null;
  }

  const match = ISO_UTC_REGEX.exec(value);

  if (!match) {
    return null;
  }

  const [, yearText, monthText, dayText, hourText, minuteText, secondText, millisecondText] =
    match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = secondText ? Number(secondText) : 0;
  const millisecond = millisecondText
    ? Number(millisecondText.padEnd(3, "0"))
    : 0;
  const date = new Date(
    Date.UTC(year, month - 1, day, hour, minute, second, millisecond)
  );

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day ||
    date.getUTCHours() !== hour ||
    date.getUTCMinutes() !== minute ||
    date.getUTCSeconds() !== second ||
    date.getUTCMilliseconds() !== millisecond
  ) {
    return null;
  }

  return date;
}

function isUniqueConstraintError(error) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

function isPastBooking(booking, referenceTime) {
  return (
    booking.startTime.getTime() < referenceTime.getTime() ||
    booking.status === "cancelled"
  );
}

function sortAllBookings(bookings, referenceTime) {
  return [...bookings].sort((left, right) => {
    const leftIsPast = isPastBooking(left, referenceTime);
    const rightIsPast = isPastBooking(right, referenceTime);

    if (!leftIsPast && !rightIsPast) {
      return left.startTime.getTime() - right.startTime.getTime();
    }

    if (leftIsPast && rightIsPast) {
      return right.startTime.getTime() - left.startTime.getTime();
    }

    return leftIsPast ? 1 : -1;
  });
}

function buildBookingResponse(booking, eventType, host) {
  return {
    id: booking.id,
    eventTypeId: booking.eventTypeId,
    eventTitle: eventType?.title || "Untitled event",
    hostName: host?.name || "Host",
    hostEmail: host?.email || null,
    guestName: booking.guestName,
    guestEmail: booking.guestEmail,
    startTime: booking.startTime,
    endTime: booking.endTime,
    status: booking.status,
  };
}

function buildConflictResponse(res) {
  return res.status(409).json({
    error: "SLOT_UNAVAILABLE",
    message:
      "This time slot is no longer available. Please select another time.",
  });
}

export async function getAllBookings(req, res, next) {
  try {
    const statusFilter =
      typeof req.query.status === "string" && req.query.status.trim() !== ""
        ? req.query.status.trim()
        : null;

    if (statusFilter && !BOOKING_FILTERS.has(statusFilter)) {
      return sendValidationError(
        res,
        "status must be either 'upcoming' or 'past' when provided."
      );
    }

    const now = new Date();
    const where = {
      eventType: {
        is: {
          userId: req.user.id,
        },
      },
    };

    if (statusFilter === "upcoming") {
      where.AND = [
        {
          startTime: {
            gte: now,
          },
        },
        {
          status: {
            not: "cancelled",
          },
        },
      ];
    }

    if (statusFilter === "past") {
      where.OR = [
        {
          startTime: {
            lt: now,
          },
        },
        {
          status: "cancelled",
        },
      ];
    }

    const bookings = await prisma.booking.findMany({
      where,
      include: {
        eventType: {
          select: {
            title: true,
            duration: true,
          },
        },
      },
      ...(statusFilter === "upcoming"
        ? {
            orderBy: {
              startTime: "asc",
            },
          }
        : {}),
      ...(statusFilter === "past"
        ? {
            orderBy: {
              startTime: "desc",
            },
          }
        : {}),
    });

    const normalizedBookings =
      statusFilter === null ? sortAllBookings(bookings, now) : bookings;

    return res.status(200).json({
      bookings: normalizedBookings,
    });
  } catch (error) {
    return next(error);
  }
}

export async function createBooking(req, res, next) {
  try {
    const { eventTypeId, guestName, guestEmail, startTime } = req.body ?? {};

    if (!Number.isInteger(eventTypeId) || eventTypeId <= 0) {
      return sendValidationError(
        res,
        "eventTypeId is required and must be a positive integer."
      );
    }

    if (typeof guestName !== "string" || guestName.trim() === "") {
      return sendValidationError(
        res,
        "guestName is required and must be a non-empty string."
      );
    }

    const trimmedGuestName = guestName.trim();

    if (trimmedGuestName.length > 100) {
      return sendValidationError(
        res,
        "guestName must be 100 characters or fewer."
      );
    }

    if (typeof guestEmail !== "string" || guestEmail.trim() === "") {
      return sendValidationError(
        res,
        "guestEmail is required and must be a valid email address."
      );
    }

    const normalizedGuestEmail = guestEmail.trim();

    if (!EMAIL_REGEX.test(normalizedGuestEmail)) {
      return sendValidationError(
        res,
        "guestEmail is required and must be a valid email address."
      );
    }

    const parsedStartTime = parseUtcIsoString(startTime);

    if (!parsedStartTime) {
      return sendValidationError(
        res,
        "startTime is required and must be a valid ISO 8601 UTC string."
      );
    }

    const eventType = await prisma.eventType.findFirst({
      where: {
        id: eventTypeId,
        isActive: true,
      },
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    });

    if (!eventType) {
      return sendNotFound(
        res,
        "EVENT_TYPE_NOT_FOUND",
        "The selected event type was not found or is inactive."
      );
    }

    const endTime = new Date(
      parsedStartTime.getTime() + eventType.duration * 60 * 1000
    );

    let createdBooking;

    try {
      createdBooking = await prisma.$transaction(async (tx) => {
        const slotStartTime = new Date(parsedStartTime.getTime());
        const slotEndTime = new Date(endTime.getTime());

        const conflict = await tx.booking.findFirst({
          where: {
            eventTypeId,
            startTime: slotStartTime,
            status: "confirmed",
          },
          select: {
            id: true,
          },
        });

        if (conflict) {
          throw new ConflictError(
            "SLOT_UNAVAILABLE",
            "This time slot is no longer available. Please select another time."
          );
        }

        const booking = await tx.booking.create({
          data: {
            eventTypeId,
            guestName: trimmedGuestName,
            guestEmail: normalizedGuestEmail,
            startTime: slotStartTime,
            endTime: slotEndTime,
            status: "confirmed",
          },
        });

        return booking;
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return buildConflictResponse(res);
      }

      return next(error);
    }

    const bookingResponse = buildBookingResponse(
      createdBooking,
      eventType,
      eventType.user
    );

    sendBookingConfirmationEmail({
      booking: createdBooking,
      eventType,
      host: eventType.user,
    }).catch((error) => {
      console.error("Email failed:", error);
    });

    return res.status(201).json({
      bookingId: createdBooking.id,
      message: "Booking confirmed.",
      booking: bookingResponse,
    });
  } catch (error) {
    return next(error);
  }
}

export async function cancelBooking(req, res, next) {
  try {
    const bookingId = parseBookingId(req.params.id);

    if (!bookingId) {
      return sendNotFound(res, "BOOKING_NOT_FOUND", "Booking not found.");
    }

    const existingBooking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        eventType: {
          is: {
            userId: req.user.id,
          },
        },
      },
      include: {
        eventType: {
          select: {
            title: true,
            duration: true,
            user: {
              select: {
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!existingBooking) {
      return sendNotFound(res, "BOOKING_NOT_FOUND", "Booking not found.");
    }

    if (existingBooking.status === "cancelled") {
      return res.status(409).json({
        error: "ALREADY_CANCELLED",
        message: "Booking is already cancelled.",
      });
    }

    const updateResult = await prisma.booking.updateMany({
      where: {
        id: existingBooking.id,
        status: {
          not: "cancelled",
        },
      },
      data: {
        status: "cancelled",
      },
    });

    if (updateResult.count === 0) {
      return res.status(409).json({
        error: "ALREADY_CANCELLED",
        message: "Booking is already cancelled.",
      });
    }

    sendCancellationEmail({
      booking: {
        ...existingBooking,
        status: "cancelled",
      },
      eventType: existingBooking.eventType,
      host: existingBooking.eventType.user,
    }).catch((error) => {
      console.error("Email failed:", error);
    });

    return res.status(200).json({
      message: "Booking cancelled successfully.",
      bookingId: existingBooking.id,
      status: "cancelled",
    });
  } catch (error) {
    return next(error);
  }
}

export async function rescheduleBooking(req, res, next) {
  try {
    const bookingId = parseBookingId(req.params.id);

    if (!bookingId) {
      return sendNotFound(res, "BOOKING_NOT_FOUND", "Booking not found.");
    }

    const { newStartTime } = req.body ?? {};
    const parsedNewStartTime = parseUtcIsoString(newStartTime);

    if (!parsedNewStartTime) {
      return sendValidationError(
        res,
        "newStartTime is required and must be a valid ISO 8601 UTC string."
      );
    }

    if (parsedNewStartTime.getTime() <= Date.now()) {
      return sendValidationError(
        res,
        "newStartTime must be in the future."
      );
    }

    const existingBooking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        eventType: {
          is: {
            userId: req.user.id,
          },
        },
      },
      include: {
        eventType: {
          select: {
            id: true,
            title: true,
            duration: true,
          },
        },
      },
    });

    if (!existingBooking) {
      return sendNotFound(res, "BOOKING_NOT_FOUND", "Booking not found.");
    }

    if (existingBooking.status !== "confirmed") {
      return res.status(409).json({
        error: "BOOKING_NOT_RESCHEDULABLE",
        message: "Only confirmed bookings can be rescheduled.",
      });
    }

    const newEndTime = new Date(
      parsedNewStartTime.getTime() + existingBooking.eventType.duration * 60 * 1000
    );

    let updatedBooking;

    try {
      updatedBooking = await prisma.$transaction(async (tx) => {
        const conflict = await tx.booking.findFirst({
          where: {
            eventTypeId: existingBooking.eventTypeId,
            id: {
              not: existingBooking.id,
            },
            startTime: parsedNewStartTime,
            status: "confirmed",
          },
          select: {
            id: true,
          },
        });

        if (conflict) {
          throw new ConflictError(
            "SLOT_UNAVAILABLE",
            "This time slot is no longer available. Please select another time."
          );
        }

        const updateResult = await tx.booking.updateMany({
          where: {
            id: existingBooking.id,
            status: "confirmed",
          },
          data: {
            startTime: parsedNewStartTime,
            endTime: newEndTime,
          },
        });

        if (updateResult.count === 0) {
          throw createHttpError(
            409,
            "BOOKING_NOT_RESCHEDULABLE",
            "Only confirmed bookings can be rescheduled."
          );
        }

        return tx.booking.findUnique({
          where: {
            id: existingBooking.id,
          },
          include: {
            eventType: {
              select: {
                title: true,
                duration: true,
              },
            },
          },
        });
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return buildConflictResponse(res);
      }

      return next(error);
    }

    return res.status(200).json({
      message: "Booking rescheduled successfully.",
      booking: updatedBooking,
    });
  } catch (error) {
    return next(error);
  }
}

export default {
  cancelBooking,
  createBooking,
  getAllBookings,
  rescheduleBooking,
};
