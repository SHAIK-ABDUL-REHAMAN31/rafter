import {
  EventRegistrationStatus,
  EventStatus,
  type Prisma,
  type PrismaClient,
} from "@prisma/client";
import { Errors } from "../../utils/errors";
import type {
  CreateEventInput,
  EventRecord,
  EventRepository,
  UpdateEventInput,
} from "./events.types";

const EVENT_INCLUDE = {
  creator: {
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarKey: true,
    },
  },
  registrations: {
    where: { status: EventRegistrationStatus.REGISTERED },
    select: { userId: true, status: true },
  },
} satisfies Prisma.EventInclude;

type EventRow = Prisma.EventGetPayload<{ include: typeof EVENT_INCLUDE }>;

function toEventRecord(row: EventRow, viewerId?: string): EventRecord {
  const viewerReg = viewerId
    ? row.registrations.find((r) => r.userId === viewerId)
    : undefined;

  return {
    id: row.id,
    creatorId: row.creatorId,
    title: row.title,
    description: row.description,
    location: row.location,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    capacity: row.capacity,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    creator: row.creator,
    registeredCount: row.registrations.length,
    viewerRegistrationStatus: viewerReg ? viewerReg.status : null,
  };
}

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createEvent(creatorId: string, input: CreateEventInput): Promise<EventRecord> {
    const row = await this.prisma.event.create({
      data: {
        creatorId,
        title: input.title,
        description: input.description,
        location: input.location,
        startsAt: input.startsAt,
        endsAt: input.endsAt ?? null,
        capacity: input.capacity ?? null,
        status: EventStatus.DRAFT,
      },
      include: EVENT_INCLUDE,
    });
    return toEventRecord(row, creatorId);
  }

  async findById(eventId: string, viewerId?: string): Promise<EventRecord | null> {
    const row = await this.prisma.event.findUnique({
      where: { id: eventId },
      include: EVENT_INCLUDE,
    });
    return row ? toEventRecord(row, viewerId) : null;
  }

  async listPublished(options: {
    viewerId?: string;
    q?: string;
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<EventRecord[]> {
    const rows = await this.prisma.event.findMany({
      where: {
        status: EventStatus.PUBLISHED,
        ...(options.q
          ? {
              OR: [
                { title: { contains: options.q, mode: "insensitive" } },
                { description: { contains: options.q, mode: "insensitive" } },
                { location: { contains: options.q, mode: "insensitive" } },
              ],
            }
          : {}),
        ...(options.cursor
          ? {
              AND: [
                {
                  OR: [
                    { createdAt: { lt: options.cursor.createdAt } },
                    { createdAt: options.cursor.createdAt, id: { lt: options.cursor.id } },
                  ],
                },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: options.limit + 1,
      include: EVENT_INCLUDE,
    });

    return rows.map((row) => toEventRecord(row, options.viewerId));
  }

  async updateEvent(
    eventId: string,
    input: UpdateEventInput,
    viewerId?: string,
  ): Promise<EventRecord> {
    const row = await this.prisma.event.update({
      where: { id: eventId },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
        ...(input.endsAt !== undefined ? { endsAt: input.endsAt } : {}),
        ...(input.capacity !== undefined ? { capacity: input.capacity } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
      },
      include: EVENT_INCLUDE,
    });
    return toEventRecord(row, viewerId);
  }

  async registerUser(eventId: string, userId: string): Promise<EventRecord> {
    return this.prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({
        where: { id: eventId },
        include: EVENT_INCLUDE,
      });
      if (!event) {
        throw Errors.notFound("Event not found");
      }
      if (event.status !== EventStatus.PUBLISHED) {
        throw Errors.conflict("Registrations are only open for published events");
      }

      const alreadyRegistered = event.registrations.some((r) => r.userId === userId);
      if (alreadyRegistered) {
        return toEventRecord(event, userId);
      }

      if (event.capacity !== null && event.registrations.length >= event.capacity) {
        throw Errors.conflict("Event capacity has been reached");
      }

      await tx.eventRegistration.upsert({
        where: { eventId_userId: { eventId, userId } },
        create: {
          eventId,
          userId,
          status: EventRegistrationStatus.REGISTERED,
        },
        update: {
          status: EventRegistrationStatus.REGISTERED,
        },
      });

      const refreshed = await tx.event.findUniqueOrThrow({
        where: { id: eventId },
        include: EVENT_INCLUDE,
      });
      return toEventRecord(refreshed, userId);
    });
  }

  async cancelRegistration(eventId: string, userId: string): Promise<EventRecord> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.eventRegistration.findUnique({
        where: { eventId_userId: { eventId, userId } },
      });
      if (!existing || existing.status !== EventRegistrationStatus.REGISTERED) {
        throw Errors.notFound("Active event registration not found");
      }

      await tx.eventRegistration.update({
        where: { id: existing.id },
        data: { status: EventRegistrationStatus.CANCELLED },
      });

      const refreshed = await tx.event.findUniqueOrThrow({
        where: { id: eventId },
        include: EVENT_INCLUDE,
      });
      return toEventRecord(refreshed, userId);
    });
  }
}
