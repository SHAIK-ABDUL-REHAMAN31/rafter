import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.middleware";
import type { paginationQuerySchema } from "../../utils/pagination";
import type {
  conversationIdParamSchema,
  createConversationSchema,
  editMessageSchema,
  markReadSchema,
  messageIdParamSchema,
  sendMessageSchema,
} from "./messaging.schemas";
import type { MessagingService } from "./messaging.service";

export class MessagingController {
  constructor(private readonly service: MessagingService) {}

  createConversation = async (req: Request, res: Response): Promise<void> => {
    const { body } = getValidated<typeof createConversationSchema>(res);
    const convo = await this.service.createOrGetConversation(
      req.authUser,
      body.participantIds,
    );
    res.status(201).json({ data: convo });
  };

  listConversations = async (req: Request, res: Response): Promise<void> => {
    const { query } = getValidated<never, typeof paginationQuerySchema>(res);
    const result = await this.service.listConversations(req.authUser, query);
    res.status(200).json(result);
  };

  listMessages = async (req: Request, res: Response): Promise<void> => {
    const { params, query } = getValidated<
      never,
      typeof paginationQuerySchema,
      typeof conversationIdParamSchema
    >(res);
    const result = await this.service.listMessages(
      params.conversationId,
      req.authUser,
      query,
    );
    res.status(200).json(result);
  };

  sendMessage = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof sendMessageSchema,
      never,
      typeof conversationIdParamSchema
    >(res);
    const { message, deduplicated } = await this.service.sendMessage(
      params.conversationId,
      req.authUser,
      body,
    );
    res.status(deduplicated ? 200 : 201).json({ data: message });
  };

  markRead = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof markReadSchema,
      never,
      typeof conversationIdParamSchema
    >(res);
    const result = await this.service.markRead(
      params.conversationId,
      req.authUser,
      body.readAt,
    );
    res.status(200).json({ data: result });
  };

  editMessage = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof editMessageSchema,
      never,
      typeof messageIdParamSchema
    >(res);
    const updated = await this.service.editMessage(
      params.messageId,
      req.authUser,
      body.body,
    );
    res.status(200).json({ data: updated });
  };

  deleteMessage = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof messageIdParamSchema>(res);
    await this.service.deleteMessage(params.messageId, req.authUser);
    res.status(204).send();
  };
}
