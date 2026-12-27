import { Router, type RequestHandler } from "express";
import type { AuthMiddlewares } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { paginationQuerySchema } from "../../utils/pagination";
import type { MessagingController } from "./messaging.controller";
import {
  conversationIdParamSchema,
  createConversationSchema,
  editMessageSchema,
  markReadSchema,
  messageIdParamSchema,
  sendMessageSchema,
} from "./messaging.schemas";

export interface MessagingRouterDeps {
  controller: MessagingController;
  auth: AuthMiddlewares;
  readLimiter: RequestHandler;
  writeLimiter: RequestHandler;
  strictLimiter: RequestHandler;
  conversationMessageLimiter?: RequestHandler;
}

export function createMessagingRouter(deps: MessagingRouterDeps): Router {
  const router = Router();

  router.post(
    "/conversations",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ body: createConversationSchema }),
    asyncHandler(deps.controller.createConversation),
  );

  router.get(
    "/conversations",
    deps.auth.requireAuth,
    deps.readLimiter,
    validateRequest({ query: paginationQuerySchema }),
    asyncHandler(deps.controller.listConversations),
  );

  router.get(
    "/conversations/:conversationId/messages",
    deps.auth.requireAuth,
    deps.readLimiter,
    validateRequest({
      params: conversationIdParamSchema,
      query: paginationQuerySchema,
    }),
    asyncHandler(deps.controller.listMessages),
  );

  router.post(
    "/conversations/:conversationId/messages",
    deps.auth.requireAuth,
    deps.strictLimiter,
    ...(deps.conversationMessageLimiter ? [deps.conversationMessageLimiter] : []),
    validateRequest({
      params: conversationIdParamSchema,
      body: sendMessageSchema,
    }),
    asyncHandler(deps.controller.sendMessage),
  );

  router.post(
    "/conversations/:conversationId/read",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({
      params: conversationIdParamSchema,
      body: markReadSchema,
    }),
    asyncHandler(deps.controller.markRead),
  );

  router.patch(
    "/messages/:messageId",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({
      params: messageIdParamSchema,
      body: editMessageSchema,
    }),
    asyncHandler(deps.controller.editMessage),
  );

  router.delete(
    "/messages/:messageId",
    deps.auth.requireAuth,
    deps.writeLimiter,
    validateRequest({ params: messageIdParamSchema }),
    asyncHandler(deps.controller.deleteMessage),
  );

  return router;
}
