import { Prisma } from "@prisma/client";

import prisma from "./prisma.js";

const DEFAULT_ADMIN_PROFILE = {
  name: "John Doe",
  username: "johndoe",
  email: "john@example.com",
};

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

const ADMIN_USER_SELECT = {
  id: true,
  name: true,
  username: true,
  email: true,
};

function isUniqueConstraintError(error) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

async function createDefaultAdminUser() {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: DEFAULT_ADMIN_PROFILE,
      select: ADMIN_USER_SELECT,
    });

    await tx.availability.createMany({
      data: DEFAULT_AVAILABILITY.map((entry) => ({
        userId: user.id,
        timezone: DEFAULT_TIMEZONE,
        day: entry.day,
        isEnabled: entry.isEnabled,
        startTime: entry.startTime,
        endTime: entry.endTime,
      })),
    });

    return user;
  });
}

export async function getDefaultAdminUser() {
  const existingUser = await prisma.user.findFirst({
    orderBy: {
      id: "asc",
    },
    select: ADMIN_USER_SELECT,
  });

  if (existingUser) {
    return existingUser;
  }

  try {
    return await createDefaultAdminUser();
  } catch (error) {
    if (!isUniqueConstraintError(error)) {
      throw error;
    }

    return prisma.user.findFirst({
      orderBy: {
        id: "asc",
      },
      select: ADMIN_USER_SELECT,
    });
  }
}

export default {
  getDefaultAdminUser,
};
