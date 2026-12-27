import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.middleware";
import type {
  createEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
  updateEventSchema,
} from "./events.schemas";
import type { EventService } from "./events.service";

export class EventController {
  constructor(private readonly service: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const { body } = getValidated<typeof createEventSchema>(res);
    const created = await this.service.createEvent(req.authUser, {
      title: body.title,
      description: body.description,
      location: body.location,
      startsAt: new Date(body.startsAt),
      endsAt: body.endsAt ? new Date(body.endsAt) : body.endsAt === null ? null : undefined,
      capacity: body.capacity,
    });
    res.status(201).json({ data: created });
  };

  list = async (req: Request, res: Response): Promise<void> => {
    const { query } = getValidated<never, typeof listEventsQuerySchema>(res);
    const result = await this.service.listEvents(req.authUser, query);
    res.status(200).json(result);
  };

  getOne = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof eventIdParamSchema>(res);
    const event = await this.service.getEvent(params.eventId, req.authUser);
    res.status(200).json({ data: event });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof updateEventSchema,
      never,
      typeof eventIdParamSchema
    >(res);
    const updated = await this.service.updateEvent(params.eventId, req.authUser, {
      title: body.title,
      description: body.description,
      location: body.location,
      startsAt: body.startsAt ? new Date(body.startsAt) : undefined,
      endsAt: body.endsAt ? new Date(body.endsAt) : body.endsAt === null ? null : undefined,
      capacity: body.capacity,
      status: body.status,
    });
    res.status(200).json({ data: updated });
  };

  publish = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof eventIdParamSchema>(res);
    const updated = await this.service.publishEvent(params.eventId, req.authUser);
    res.status(200).json({ data: updated });
  };

  register = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof eventIdParamSchema>(res);
    const updated = await this.service.register(params.eventId, req.authUser);
    res.status(200).json({ data: updated });
  };

  cancelRegistration = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof eventIdParamSchema>(res);
    const updated = await this.service.cancelRegistration(params.eventId, req.authUser);
    res.status(200).json({ data: updated });
  };
}
