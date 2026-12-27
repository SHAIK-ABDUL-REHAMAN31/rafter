import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.middleware";
import type {
  listNotificationsQuerySchema,
  notificationIdParamSchema,
} from "./notifications.schemas";
import type { NotificationService } from "./notifications.service";

export class NotificationController {
  constructor(private readonly service: NotificationService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const { query } = getValidated<never, typeof listNotificationsQuerySchema>(res);
    const result = await this.service.listNotifications(req.authUser, query);
    res.status(200).json(result);
  };

  markRead = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof notificationIdParamSchema>(res);
    const updated = await this.service.markRead(params.notificationId, req.authUser);
    res.status(200).json({ data: updated });
  };

  markAllRead = async (req: Request, res: Response): Promise<void> => {
    const result = await this.service.markAllRead(req.authUser);
    res.status(200).json({ data: result });
  };
}
