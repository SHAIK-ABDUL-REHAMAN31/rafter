import type { EventRegistrationStatus, EventStatus } from "@prisma/client";

export interface EventCreatorSummary {
  id: string;
  username: string;
  displayName: string;
  avatarKey: string | null;
}

export interface EventRecord {
  id: string;
  creatorId: string;
  title: string;
  description: string;
  location: string;
  startsAt: Date;
  endsAt: Date | null;
  capacity: number | null;
  status: EventStatus;
  createdAt: Date;
  updatedAt: Date;
  creator: EventCreatorSummary;
  registeredCount: number;
  viewerRegistrationStatus: EventRegistrationStatus | null;
}

export interface EventDto {
  id: string;
  creatorId: string;
  creator: EventCreatorSummary;
  title: string;
  description: string;
  location: string;
  startsAt: string;
  endsAt: string | null;
  capacity: number | null;
  status: EventStatus;
  registeredCount: number;
  viewerRegistrationStatus: EventRegistrationStatus | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEventInput {
  title: string;
  description: string;
  location: string;
  startsAt: Date;
  endsAt?: Date | null;
  capacity?: number | null;
}

export interface UpdateEventInput {
  title?: string;
  description?: string;
  location?: string;
  startsAt?: Date;
  endsAt?: Date | null;
  capacity?: number | null;
  status?: EventStatus;
}

export interface EventRepository {
  createEvent(creatorId: string, input: CreateEventInput): Promise<EventRecord>;
  findById(eventId: string, viewerId?: string): Promise<EventRecord | null>;
  listPublished(options: {
    viewerId?: string;
    q?: string;
    limit: number;
    cursor?: { createdAt: Date; id: string };
  }): Promise<EventRecord[]>;
  updateEvent(eventId: string, input: UpdateEventInput, viewerId?: string): Promise<EventRecord>;
  registerUser(eventId: string, userId: string): Promise<EventRecord>;
  cancelRegistration(eventId: string, userId: string): Promise<EventRecord>;
}
