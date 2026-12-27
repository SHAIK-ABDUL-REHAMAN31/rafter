import { EventStatus } from "@prisma/client";
import {
  requireAuthenticatedUser,
  requireResourceOwner,
} from "../../core/policies/authorization";
import type { AuthenticatedUser } from "../../types/express";
import { Errors } from "../../utils/errors";
import {
  buildPaginatedResult,
  decodeCursor,
  type PaginatedResult,
} from "../../utils/pagination";
import type { ProfileRepository } from "../profiles/profiles.types";
import type {
  CreateEventInput,
  EventDto,
  EventRecord,
  EventRepository,
  UpdateEventInput,
} from "./events.types";

function toDto(row: EventRecord): EventDto {
  return {
    id: row.id,
    creatorId: row.creatorId,
    creator: row.creator,
    title: row.title,
    description: row.description,
    location: row.location,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt ? row.endsAt.toISOString() : null,
    capacity: row.capacity,
    status: row.status,
    registeredCount: row.registeredCount,
    viewerRegistrationStatus: row.viewerRegistrationStatus,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class EventService {
  constructor(
    private readonly eventRepo: EventRepository,
    private readonly profileRepo: ProfileRepository,
  ) {}

  async createEvent(
    authUser: AuthenticatedUser | undefined,
    input: CreateEventInput,
  ): Promise<EventDto> {
    const user = requireAuthenticatedUser(authUser);
    await this.profileRepo.ensureProfile(user.id, user.email);
    const created = await this.eventRepo.createEvent(user.id, input);
    return toDto(created);
  }

  async listEvents(
    viewer: AuthenticatedUser | undefined,
    query: { q?: string; limit: number; cursor?: string },
  ): Promise<PaginatedResult<EventDto>> {
    const cursor = query.cursor ? decodeCursor(query.cursor) : undefined;
    const rows = await this.eventRepo.listPublished({
      viewerId: viewer?.id,
      q: query.q,
      limit: query.limit,
      cursor,
    });
    const pageResult = buildPaginatedResult(rows, query.limit);
    return {
      data: pageResult.data.map(toDto),
      page: pageResult.page,
    };
  }

  async getEvent(eventId: string, viewer?: AuthenticatedUser): Promise<EventDto> {
    const event = await this.eventRepo.findById(eventId, viewer?.id);
    if (!event) {
      throw Errors.notFound("Event not found");
    }
    if (
      event.status !== EventStatus.PUBLISHED &&
      event.creatorId !== viewer?.id &&
      viewer?.role !== "ADMIN"
    ) {
      throw Errors.forbidden("This event is not publicly available");
    }
    return toDto(event);
  }

  async updateEvent(
    eventId: string,
    authUser: AuthenticatedUser | undefined,
    input: UpdateEventInput,
  ): Promise<EventDto> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.eventRepo.findById(eventId, user.id);
    if (!existing) {
      throw Errors.notFound("Event not found");
    }
    requireResourceOwner(user, existing.creatorId, true);

    const nextStart = input.startsAt ?? existing.startsAt;
    const nextEnd = input.endsAt !== undefined ? input.endsAt : existing.endsAt;
    if (nextEnd && nextEnd < nextStart) {
      throw Errors.validation("endsAt must be on or after startsAt");
    }

    const updated = await this.eventRepo.updateEvent(eventId, input, user.id);
    return toDto(updated);
  }

  async publishEvent(
    eventId: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<EventDto> {
    const user = requireAuthenticatedUser(authUser);
    const existing = await this.eventRepo.findById(eventId, user.id);
    if (!existing) {
      throw Errors.notFound("Event not found");
    }
    requireResourceOwner(user, existing.creatorId, true);
    if (existing.status === EventStatus.CANCELLED) {
      throw Errors.conflict("Cancelled events cannot be published");
    }
    const updated = await this.eventRepo.updateEvent(
      eventId,
      { status: EventStatus.PUBLISHED },
      user.id,
    );
    return toDto(updated);
  }

  async register(
    eventId: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<EventDto> {
    const user = requireAuthenticatedUser(authUser);
    await this.profileRepo.ensureProfile(user.id, user.email);
    const updated = await this.eventRepo.registerUser(eventId, user.id);
    return toDto(updated);
  }

  async cancelRegistration(
    eventId: string,
    authUser: AuthenticatedUser | undefined,
  ): Promise<EventDto> {
    const user = requireAuthenticatedUser(authUser);
    const updated = await this.eventRepo.cancelRegistration(eventId, user.id);
    return toDto(updated);
  }
}
