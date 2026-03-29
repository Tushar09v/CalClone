import { Prisma } from "@prisma/client";

import prisma from "../lib/prisma.js";
import { slugify } from "../lib/slugify.js";

const ALLOWED_DURATIONS = new Set([15, 30, 45, 60, 90, 120]);
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function notFoundResponse(res, message = "Event type not found.") {
  return res.status(404).json({
    error: "NOT_FOUND",
    message,
  });
}

function validateTitle(title) {
  if (typeof title !== "string" || title.trim() === "") {
    return "Title is required and must be a non-empty string.";
  }

  if (title.length > 100) {
    return "Title must be 100 characters or fewer.";
  }

  return null;
}

function validateDescription(description) {
  if (
    description !== undefined &&
    description !== null &&
    typeof description !== "string"
  ) {
    return "Description must be a string.";
  }

  return null;
}

function validateDuration(duration) {
  if (!Number.isInteger(duration)) {
    return "Duration is required and must be one of 15, 30, 45, 60, 90, or 120.";
  }

  if (!ALLOWED_DURATIONS.has(duration)) {
    return "Duration must be one of 15, 30, 45, 60, 90, or 120.";
  }

  return null;
}

function validateSlug(slug) {
  if (typeof slug !== "string" || slug.trim() === "") {
    return "Slug is required and must be a non-empty string.";
  }

  if (slug.length > 60) {
    return "Slug must be 60 characters or fewer.";
  }

  if (!SLUG_REGEX.test(slug)) {
    const suggestedSlug = slugify(slug);
    const suffix = suggestedSlug
      ? ` Suggested slug: "${suggestedSlug}".`
      : "";

    return `Slug must contain only lowercase letters, numbers, and single hyphens between words.${suffix}`;
  }

  return null;
}

function validateBufferTime(bufferTime) {
  if (!Number.isInteger(bufferTime) || bufferTime < 0) {
    return "Buffer time must be a non-negative integer.";
  }

  return null;
}

function parseId(idParam) {
  const id = Number.parseInt(idParam, 10);

  return Number.isInteger(id) && id > 0 ? id : null;
}

function sendValidationError(res, message) {
  return res.status(400).json({
    error: "VALIDATION_ERROR",
    message,
  });
}

function isUniqueConstraintError(error) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

function attachUsername(eventType, username) {
  return {
    ...eventType,
    username,
  };
}

export async function getAllEventTypes(req, res, next) {
  try {
    const eventTypes = await prisma.eventType.findMany({
      where: {
        userId: req.user.id,
        isActive: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    return res
      .status(200)
      .json(eventTypes.map((eventType) => attachUsername(eventType, req.user.username)));
  } catch (error) {
    return next(error);
  }
}

export async function getEventTypeById(req, res, next) {
  try {
    const id = parseId(req.params.id);

    if (!id) {
      return notFoundResponse(res);
    }

    const eventType = await prisma.eventType.findFirst({
      where: {
        id,
        userId: req.user.id,
      },
    });

    if (!eventType || !eventType.isActive) {
      return notFoundResponse(res);
    }

    return res.status(200).json(attachUsername(eventType, req.user.username));
  } catch (error) {
    return next(error);
  }
}

export async function createEventType(req, res, next) {
  try {
    const {
      title,
      description,
      duration,
      slug,
      bufferTime = 0,
    } = req.body ?? {};

    const titleError = validateTitle(title);
    if (titleError) {
      return sendValidationError(res, titleError);
    }

    const descriptionError = validateDescription(description);
    if (descriptionError) {
      return sendValidationError(res, descriptionError);
    }

    const durationError = validateDuration(duration);
    if (durationError) {
      return sendValidationError(res, durationError);
    }

    const slugError = validateSlug(slug);
    if (slugError) {
      return sendValidationError(res, slugError);
    }

    const bufferTimeError = validateBufferTime(bufferTime);
    if (bufferTimeError) {
      return sendValidationError(res, bufferTimeError);
    }

    const eventType = await prisma.eventType.create({
      data: {
        userId: req.user.id,
        title: title.trim(),
        description: typeof description === "string" ? description.trim() : null,
        duration,
        slug: slug.trim(),
        bufferTime,
      },
    });

    return res.status(201).json(attachUsername(eventType, req.user.username));
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return res.status(409).json({
        error: "SLUG_CONFLICT",
        message:
          "This URL is already taken. Please choose a different one.",
      });
    }

    return next(error);
  }
}

export async function updateEventType(req, res, next) {
  try {
    const id = parseId(req.params.id);

    if (!id) {
      return notFoundResponse(res);
    }

    const existingEventType = await prisma.eventType.findFirst({
      where: {
        id,
        userId: req.user.id,
      },
    });

    if (!existingEventType) {
      return notFoundResponse(res);
    }

    const updates = {};
    const body = req.body ?? {};

    if (Object.prototype.hasOwnProperty.call(body, "title")) {
      const titleError = validateTitle(body.title);
      if (titleError) {
        return sendValidationError(res, titleError);
      }

      updates.title = body.title.trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, "description")) {
      const descriptionError = validateDescription(body.description);
      if (descriptionError) {
        return sendValidationError(res, descriptionError);
      }

      updates.description =
        typeof body.description === "string" ? body.description.trim() : null;
    }

    if (Object.prototype.hasOwnProperty.call(body, "duration")) {
      const durationError = validateDuration(body.duration);
      if (durationError) {
        return sendValidationError(res, durationError);
      }

      updates.duration = body.duration;
    }

    if (Object.prototype.hasOwnProperty.call(body, "slug")) {
      const slugError = validateSlug(body.slug);
      if (slugError) {
        return sendValidationError(res, slugError);
      }

      updates.slug = body.slug.trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, "bufferTime")) {
      const bufferTimeError = validateBufferTime(body.bufferTime);
      if (bufferTimeError) {
        return sendValidationError(res, bufferTimeError);
      }

      updates.bufferTime = body.bufferTime;
    }

    const eventType = await prisma.eventType.update({
      where: {
        id: existingEventType.id,
      },
      data: updates,
    });

    return res.status(200).json(attachUsername(eventType, req.user.username));
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return res.status(409).json({
        error: "SLUG_CONFLICT",
        message:
          "This URL is already taken. Please choose a different one.",
      });
    }

    return next(error);
  }
}

export async function deleteEventType(req, res, next) {
  try {
    const id = parseId(req.params.id);

    if (!id) {
      return notFoundResponse(res);
    }

    const existingEventType = await prisma.eventType.findFirst({
      where: {
        id,
        userId: req.user.id,
      },
    });

    if (!existingEventType) {
      return notFoundResponse(res);
    }

    await prisma.eventType.update({
      where: {
        id: existingEventType.id,
      },
      data: {
        isActive: false,
        updatedAt: new Date(),
      },
    });

    return res.status(200).json({
      message: "Event type deactivated successfully.",
      id: existingEventType.id,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getPublicEventType(req, res, next) {
  try {
    const username =
      typeof req.params.username === "string"
        ? req.params.username.trim().toLowerCase()
        : "";
    const slug =
      typeof req.params.slug === "string" ? req.params.slug.trim() : "";

    const user = await prisma.user.findUnique({
      where: {
        username,
      },
      select: {
        id: true,
        name: true,
        username: true,
      },
    });

    if (!user) {
      return notFoundResponse(res, "Booking page not found.");
    }

    const eventType = await prisma.eventType.findFirst({
      where: {
        userId: user.id,
        slug,
        isActive: true,
      },
      include: {
        user: {
          select: {
            name: true,
            username: true,
          },
        },
      },
    });

    if (!eventType) {
      return notFoundResponse(res, "Booking page not found.");
    }

    const { user: host, ...eventTypeData } = eventType;

    return res.status(200).json({
      eventType: eventTypeData,
      host,
    });
  } catch (error) {
    return next(error);
  }
}

export default {
  getAllEventTypes,
  getEventTypeById,
  createEventType,
  updateEventType,
  deleteEventType,
  getPublicEventType,
};
