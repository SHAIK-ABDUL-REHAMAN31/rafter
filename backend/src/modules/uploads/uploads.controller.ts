import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.middleware";
import type {
  completeUploadSchema,
  presignUploadSchema,
  uploadIdParamSchema,
} from "./uploads.schemas";
import type { UploadService } from "./uploads.service";

export class UploadController {
  constructor(private readonly service: UploadService) {}

  presign = async (req: Request, res: Response): Promise<void> => {
    const { body } = getValidated<typeof presignUploadSchema>(res);
    const result = await this.service.presignUpload(req.authUser, body);
    res.status(201).json({ data: result });
  };

  complete = async (req: Request, res: Response): Promise<void> => {
    const { body } = getValidated<typeof completeUploadSchema>(res);
    const completed = await this.service.completeUpload(req.authUser, body.uploadId);
    res.status(200).json({ data: completed });
  };

  getDownloadUrl = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof uploadIdParamSchema>(res);
    const result = await this.service.getDownloadUrl(params.uploadId, req.authUser);
    res.status(200).json({ data: result });
  };

  deleteUpload = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof uploadIdParamSchema>(res);
    await this.service.deleteUpload(params.uploadId, req.authUser);
    res.status(204).send();
  };
}
