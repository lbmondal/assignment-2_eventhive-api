
import type { Request, Response } from "express";
import AppError from "../../errors/AppError.js";
import { createEventValidationSchema } from "./event.validation.js";
import { createEventService } from "./event.service.js";

export const createEventController = async (
  req: Request,
  res: Response
) => {
  const parsedData = createEventValidationSchema.safeParse(req.body);

  if (!parsedData.success) {
    throw new AppError(
      400,
      parsedData.error.issues[0]?.message ?? "Invalid event data"
    );
  }

  if (!req.user) {
    throw new AppError(401, "You must be logged in");
  }

  const event = await createEventService(
    parsedData.data,
    req.user.id
  );

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: event,
  });
};
