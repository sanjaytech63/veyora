import { Request, Response, NextFunction } from "express";
import { emailService } from "./email.service";
import { sendSuccess } from "../../utils/response";

export class EmailController {
  async listDeliveries(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await emailService.listDeliveries({
        page: typeof req.query.page === "string" ? Number(req.query.page) : undefined,
        limit: typeof req.query.limit === "string" ? Number(req.query.limit) : undefined,
        status: typeof req.query.status === "string" ? req.query.status : undefined,
      });

      sendSuccess(res, {
        statusCode: 200,
        code: "EMAIL_DELIVERIES_FETCHED",
        message: "Email delivery records retrieved successfully.",
        data: result.items,
        meta: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getDelivery(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const record = await emailService.getDeliveryById(req.params["id"]!);
      sendSuccess(res, {
        statusCode: 200,
        code: "EMAIL_DELIVERY_FETCHED",
        message: "Email delivery record retrieved successfully.",
        data: record,
      });
    } catch (error) {
      next(error);
    }
  }

  async retryDelivery(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const record = await emailService.retryDelivery(req.params["id"]!);
      sendSuccess(res, {
        statusCode: 200,
        code: "EMAIL_DELIVERY_RETRIED",
        message: "Email delivery re-queued successfully.",
        data: record,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const emailController = new EmailController();
