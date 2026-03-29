import { Prisma } from "@prisma/client";

import prisma from "../lib/prisma.js";
import { slugify } from "../lib/slugify.js";
import {
  clearAuthCookie,
  createAuthToken,
  hashPassword,
  setAuthCookie,
  verifyPassword,
} from "../lib/auth.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const USERNAME_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DEFAULT_TIMEZONE = "UTC";
const DEFAULT_AVAILABILITY = [
  { day: "MONDAY", isEnabled: true, startTime: "09:00", endTime: "17:00" },
  { day: "TUESDAY", isEnabled: true, startTime: "09:00", endTime: "17:00" },
  { day: "WEDNESDAY", isEnabled: true, startTime: "09:00", endTime: "17:00" },
  { day: "THURSDAY", isEnabled: true, startTime: "09:00", endTime: "17:00" },
  { day: "FRIDAY", isEnabled: true, startTime: "09:00", endTime: "17:00" },
  { day: "SATURDAY", isEnabled: false, startTime: null, endTime: null },
  { day: "SUNDAY", isEnabled: false, startTime: null, endTime: null },
];

function sendValidationError(res, message) {
  return res.status(400).json({
    error: "VALIDATION_ERROR",
    message,
  });
}

function serializeUser(user) {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
  };
}

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function normalizeUsername(username) {
  return username.trim().toLowerCase();
}

function validateName(name) {
  if (typeof name !== "string" || name.trim() === "") {
    return "Name is required and must be a non-empty string.";
  }

  if (name.trim().length > 100) {
    return "Name must be 100 characters or fewer.";
  }

  return null;
}

function validateUsername(username) {
  if (typeof username !== "string" || username.trim() === "") {
    return "Username is required and must be a non-empty string.";
  }

  const normalizedUsername = normalizeUsername(username);

  if (normalizedUsername.length < 3 || normalizedUsername.length > 60) {
    return "Username must be between 3 and 60 characters.";
  }

  if (!USERNAME_REGEX.test(normalizedUsername)) {
    const suggestedUsername = slugify(normalizedUsername);
    const suggestionText = suggestedUsername
      ? ` Suggested username: "${suggestedUsername}".`
      : "";

    return `Username must contain only lowercase letters, numbers, and single hyphens between words.${suggestionText}`;
  }

  return null;
}

function validateEmail(email) {
  if (typeof email !== "string" || email.trim() === "") {
    return "Email is required and must be a valid email address.";
  }

  const normalizedEmail = normalizeEmail(email);

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return "Email is required and must be a valid email address.";
  }

  if (normalizedEmail.length > 255) {
    return "Email must be 255 characters or fewer.";
  }

  return null;
}

function validatePassword(password) {
  if (typeof password !== "string" || password.trim() === "") {
    return "Password is required.";
  }

  if (password.length < 8) {
    return "Password must be at least 8 characters long.";
  }

  if (password.length > 128) {
    return "Password must be 128 characters or fewer.";
  }

  return null;
}

function getUniqueConstraintMessage(error) {
  const targets = Array.isArray(error?.meta?.target) ? error.meta.target : [];

  if (targets.includes("email")) {
    return {
      code: "EMAIL_TAKEN",
      message: "An account with that email already exists.",
    };
  }

  if (targets.includes("username")) {
    return {
      code: "USERNAME_TAKEN",
      message: "That username is already taken.",
    };
  }

  return {
    code: "ACCOUNT_CONFLICT",
    message: "An account with those details already exists.",
  };
}

export async function register(req, res, next) {
  try {
    const { name, username, email, password } = req.body ?? {};

    const nameError = validateName(name);
    if (nameError) {
      return sendValidationError(res, nameError);
    }

    const usernameError = validateUsername(username);
    if (usernameError) {
      return sendValidationError(res, usernameError);
    }

    const emailError = validateEmail(email);
    if (emailError) {
      return sendValidationError(res, emailError);
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      return sendValidationError(res, passwordError);
    }

    const sanitizedName = name.trim();
    const sanitizedUsername = normalizeUsername(username);
    const sanitizedEmail = normalizeEmail(email);
    const passwordHash = hashPassword(password);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name: sanitizedName,
          username: sanitizedUsername,
          email: sanitizedEmail,
          passwordHash,
        },
      });

      await tx.availability.createMany({
        data: DEFAULT_AVAILABILITY.map((entry) => ({
          userId: createdUser.id,
          timezone: DEFAULT_TIMEZONE,
          day: entry.day,
          isEnabled: entry.isEnabled,
          startTime: entry.startTime,
          endTime: entry.endTime,
        })),
      });

      return createdUser;
    });

    setAuthCookie(res, createAuthToken(user.id));

    return res.status(201).json({
      message: "Account created successfully.",
      user: serializeUser(user),
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const conflict = getUniqueConstraintMessage(error);

      return res.status(409).json({
        error: conflict.code,
        message: conflict.message,
      });
    }

    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { identifier, password } = req.body ?? {};

    if (typeof identifier !== "string" || identifier.trim() === "") {
      return sendValidationError(
        res,
        "Email or username is required."
      );
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      return sendValidationError(res, passwordError);
    }

    const trimmedIdentifier = identifier.trim();
    const normalizedEmail = normalizeEmail(trimmedIdentifier);
    const normalizedUsername = normalizeUsername(trimmedIdentifier);

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          {
            email: normalizedEmail,
          },
          {
            username: normalizedUsername,
          },
        ],
      },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        passwordHash: true,
      },
    });

    if (!user?.passwordHash || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({
        error: "INVALID_CREDENTIALS",
        message: "Invalid email/username or password.",
      });
    }

    setAuthCookie(res, createAuthToken(user.id));

    return res.status(200).json({
      message: "Signed in successfully.",
      user: serializeUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

export function logout(_req, res) {
  clearAuthCookie(res);

  return res.status(200).json({
    message: "Signed out successfully.",
  });
}

export function getCurrentUser(req, res) {
  return res.status(200).json({
    user: serializeUser(req.user),
  });
}

export default {
  register,
  login,
  logout,
  getCurrentUser,
};
