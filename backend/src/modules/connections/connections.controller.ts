import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.middleware";
import type { paginationQuerySchema } from "../../utils/pagination";
import type {
  connectionRequestIdParamSchema,
  connectionUserIdParamSchema,
  createConnectionRequestSchema,
} from "./connections.schemas";
import type { ConnectionService } from "./connections.service";

export class ConnectionController {
  constructor(private readonly service: ConnectionService) {}

  sendRequest = async (req: Request, res: Response): Promise<void> => {
    const { body } = getValidated<typeof createConnectionRequestSchema>(res);
    const created = await this.service.sendRequest(req.authUser, body.recipientId);
    res.status(201).json({ data: created });
  };

  listIncoming = async (req: Request, res: Response): Promise<void> => {
    const { query } = getValidated<never, typeof paginationQuerySchema>(res);
    const result = await this.service.listIncoming(req.authUser, query);
    res.status(200).json(result);
  };

  listOutgoing = async (req: Request, res: Response): Promise<void> => {
    const { query } = getValidated<never, typeof paginationQuerySchema>(res);
    const result = await this.service.listOutgoing(req.authUser, query);
    res.status(200).json(result);
  };

  acceptRequest = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof connectionRequestIdParamSchema>(res);
    const updated = await this.service.acceptRequest(params.requestId, req.authUser);
    res.status(200).json({ data: updated });
  };

  rejectRequest = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof connectionRequestIdParamSchema>(res);
    const updated = await this.service.rejectRequest(params.requestId, req.authUser);
    res.status(200).json({ data: updated });
  };

  disconnect = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof connectionUserIdParamSchema>(res);
    await this.service.disconnect(params.userId, req.authUser);
    res.status(204).send();
  };

  listConnections = async (req: Request, res: Response): Promise<void> => {
    const { query } = getValidated<never, typeof paginationQuerySchema>(res);
    const result = await this.service.listConnections(req.authUser, query);
    res.status(200).json(result);
  };
}
