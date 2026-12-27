import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.middleware";
import type {
  courseIdParamSchema,
  createCourseSchema,
  listCoursesQuerySchema,
  updateCourseSchema,
} from "./courses.schemas";
import type { CourseService } from "./courses.service";

export class CourseController {
  constructor(private readonly service: CourseService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const { body } = getValidated<typeof createCourseSchema>(res);
    const created = await this.service.createCourse(req.authUser, body);
    res.status(201).json({ data: created });
  };

  list = async (req: Request, res: Response): Promise<void> => {
    const { query } = getValidated<never, typeof listCoursesQuerySchema>(res);
    const result = await this.service.listCourses(query);
    res.status(200).json(result);
  };

  getOne = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof courseIdParamSchema>(res);
    const course = await this.service.getCourse(params.courseId, req.authUser);
    res.status(200).json({ data: course });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const { params, body } = getValidated<
      typeof updateCourseSchema,
      never,
      typeof courseIdParamSchema
    >(res);
    const updated = await this.service.updateCourse(params.courseId, req.authUser, body);
    res.status(200).json({ data: updated });
  };

  publish = async (req: Request, res: Response): Promise<void> => {
    const { params } = getValidated<never, never, typeof courseIdParamSchema>(res);
    const updated = await this.service.publishCourse(params.courseId, req.authUser);
    res.status(200).json({ data: updated });
  };
}
