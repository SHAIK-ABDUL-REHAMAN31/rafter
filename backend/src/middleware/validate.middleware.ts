import type { NextFunction, Request, Response } from "express";
import type { ZodError, ZodTypeAny, infer as ZodInfer } from "zod";
import { Errors, type ErrorFieldDetail } from "../utils/errors";

export interface ValidationSchemas<
  TBody extends ZodTypeAny = ZodTypeAny,
  TQuery extends ZodTypeAny = ZodTypeAny,
  TParams extends ZodTypeAny = ZodTypeAny,
> {
  body?: TBody;
  query?: TQuery;
  params?: TParams;
}

export interface ValidatedData<TBody = unknown, TQuery = unknown, TParams = unknown> {
  body: TBody;
  query: TQuery;
  params: TParams;
}

function formatZodIssues(error: ZodError, source: string): ErrorFieldDetail[] {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? `${source}.${issue.path.join(".")}` : source,
    message: issue.message,
  }));
}

/**
 * Validates request body, query, and params against Zod schemas and stores parsed outputs on res.locals.validated.
 */
export function validateRequest<
  TBody extends ZodTypeAny = ZodTypeAny,
  TQuery extends ZodTypeAny = ZodTypeAny,
  TParams extends ZodTypeAny = ZodTypeAny,
>(schemas: ValidationSchemas<TBody, TQuery, TParams>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const details: ErrorFieldDetail[] = [];
    const validated: ValidatedData = {
      body: req.body,
      query: req.query,
      params: req.params,
    };

    if (schemas.params) {
      const parsed = schemas.params.safeParse(req.params);
      if (!parsed.success) {
        details.push(...formatZodIssues(parsed.error, "params"));
      } else {
        validated.params = parsed.data;
      }
    }

    if (schemas.query) {
      const parsed = schemas.query.safeParse(req.query);
      if (!parsed.success) {
        details.push(...formatZodIssues(parsed.error, "query"));
      } else {
        validated.query = parsed.data;
      }
    }

    if (schemas.body) {
      const parsed = schemas.body.safeParse(req.body);
      if (!parsed.success) {
        details.push(...formatZodIssues(parsed.error, "body"));
      } else {
        validated.body = parsed.data;
      }
    }

    if (details.length > 0) {
      next(Errors.validation("Request validation failed", details));
      return;
    }

    res.locals.validated = validated;
    next();
  };
}

/**
 * Retrieves typed validated payload stored by validateRequest.
 */
export function getValidated<
  TBody extends ZodTypeAny = ZodTypeAny,
  TQuery extends ZodTypeAny = ZodTypeAny,
  TParams extends ZodTypeAny = ZodTypeAny,
>(res: Response): ValidatedData<ZodInfer<TBody>, ZodInfer<TQuery>, ZodInfer<TParams>> {
  return res.locals.validated as ValidatedData<
    ZodInfer<TBody>,
    ZodInfer<TQuery>,
    ZodInfer<TParams>
  >;
}
