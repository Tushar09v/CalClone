import { PrismaClient } from "@prisma/client";

import { hashPassword } from "../src/lib/auth.js";

const prisma = new PrismaClient();

function addDays(baseDate, offsetDays, hours, minutes = 0) {
  const date = new Date(baseDate);
  date.setUTCDate(date.getUTCDate() + offsetDays);
  date.setUTCHours(hours, minutes, 0, 0);
  return date;
}

function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

async function main() {
  const defaultUserId = 1;
  const now = new Date();
  const demoPasswordHash = hashPassword("demo-password-123");

  await prisma.user.upsert({
    where: { id: defaultUserId },
    update: {
      name: "John Doe",
      username: "johndoe",
      email: "john@example.com",
      passwordHash: demoPasswordHash,
    },
    create: {
      id: defaultUserId,
      name: "John Doe",
      username: "johndoe",
      email: "john@example.com",
      passwordHash: demoPasswordHash,
    },
  });

  const eventTypes = [
    {
      userId: defaultUserId,
      title: "15-Minute Quick Sync",
      slug: "quick-sync",
      duration: 15,
      description: "A short sync for quick questions and updates.",
    },
    {
      userId: defaultUserId,
      title: "30-Minute Discovery Call",
      slug: "30min-discovery",
      duration: 30,
      description: "An introductory call to explore goals and next steps.",
    },
    {
      userId: defaultUserId,
      title: "60-Minute Deep Dive",
      slug: "60min-deep-dive",
      duration: 60,
      description: "A longer session for detailed planning and collaboration.",
    },
  ];

  for (const eventType of eventTypes) {
    await prisma.eventType.upsert({
      where: {
        userId_slug: {
          userId: eventType.userId,
          slug: eventType.slug,
        },
      },
      update: {
        title: eventType.title,
        description: eventType.description,
        duration: eventType.duration,
        bufferTime: 0,
        isActive: true,
      },
      create: {
        ...eventType,
        bufferTime: 0,
        isActive: true,
      },
    });
  }

  await prisma.availability.deleteMany({
    where: {
      userId: defaultUserId,
      day: {
        in: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      },
    },
  });

  const availabilityRows = [
    { day: "MONDAY", isEnabled: true, startTime: "09:00", endTime: "17:00" },
    { day: "TUESDAY", isEnabled: true, startTime: "09:00", endTime: "17:00" },
    { day: "WEDNESDAY", isEnabled: true, startTime: "09:00", endTime: "17:00" },
    { day: "THURSDAY", isEnabled: true, startTime: "09:00", endTime: "17:00" },
    { day: "FRIDAY", isEnabled: true, startTime: "09:00", endTime: "17:00" },
    { day: "SATURDAY", isEnabled: false, startTime: null, endTime: null },
    { day: "SUNDAY", isEnabled: false, startTime: null, endTime: null },
  ];

  for (const row of availabilityRows) {
    await prisma.availability.upsert({
      where: {
        userId_day: {
          userId: defaultUserId,
          day: row.day,
        },
      },
      update: {
        timezone: "UTC",
        isEnabled: row.isEnabled,
        startTime: row.startTime,
        endTime: row.endTime,
      },
      create: {
        userId: defaultUserId,
        timezone: "UTC",
        ...row,
      },
    });
  }

  const quickSync = await prisma.eventType.findUniqueOrThrow({
    where: {
      userId_slug: {
        userId: defaultUserId,
        slug: "quick-sync",
      },
    },
  });

  const discoveryCall = await prisma.eventType.findUniqueOrThrow({
    where: {
      userId_slug: {
        userId: defaultUserId,
        slug: "30min-discovery",
      },
    },
  });

  const deepDive = await prisma.eventType.findUniqueOrThrow({
    where: {
      userId_slug: {
        userId: defaultUserId,
        slug: "60min-deep-dive",
      },
    },
  });

  const bookingSeeds = [
    {
      id: 1,
      eventTypeId: quickSync.id,
      guestName: "Alice Johnson",
      guestEmail: "alice@example.com",
      startTime: addDays(now, 3, 10, 0),
      status: "confirmed",
      duration: quickSync.duration,
    },
    {
      id: 2,
      eventTypeId: discoveryCall.id,
      guestName: "Bob Smith",
      guestEmail: "bob@example.com",
      startTime: addDays(now, 7, 14, 0),
      status: "confirmed",
      duration: discoveryCall.duration,
    },
    {
      id: 3,
      eventTypeId: quickSync.id,
      guestName: "Carol White",
      guestEmail: "carol@example.com",
      startTime: addDays(now, -5, 9, 0),
      status: "confirmed",
      duration: quickSync.duration,
    },
    {
      id: 4,
      eventTypeId: discoveryCall.id,
      guestName: "David Lee",
      guestEmail: "david@example.com",
      startTime: addDays(now, -10, 11, 0),
      status: "confirmed",
      duration: discoveryCall.duration,
    },
    {
      id: 5,
      eventTypeId: deepDive.id,
      guestName: "Eve Sharma",
      guestEmail: "eve@example.com",
      startTime: addDays(now, -2, 15, 0),
      status: "cancelled",
      duration: deepDive.duration,
    },
  ];

  const bookings = bookingSeeds.map(({ duration, startTime, ...booking }) => ({
    ...booking,
    startTime,
    endTime: addMinutes(startTime, duration),
  }));

  for (const booking of bookings) {
    await prisma.booking.upsert({
      where: { id: booking.id },
      update: booking,
      create: booking,
    });
  }
}

main()
  .then(async () => {
    console.log(
      "✅ Seed complete. Demo user: john@example.com / demo-password-123"
    );
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error("Seed failed:", error);
    await prisma.$disconnect();
    process.exit(1);
  });
