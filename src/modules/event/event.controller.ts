
import type { Request, Response } from "express";
import AppError from "../../errors/AppError";
import { createEventValidationSchema, updateEventValidationSchema } from "./event.validation";


import { 
  createEventService,
  getAllEventsService,
  getEventByIdService,
  updateEventService,
  deleteEventService,
 } from "./event.service";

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



export const getAllEventsController = async (
  req: Request,
  res: Response
) => {
  const search =
    typeof req.query.search === "string"
      ? req.query.search
      : undefined;

  const events = await getAllEventsService(search);

  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events,
  });
};



export const getEventByIdController = async (
  req: Request,
  res: Response
) => {
  const eventId = Number(req.params.id);

  if (!Number.isInteger(eventId) || eventId <= 0) {
    throw new AppError(400, "Invalid event ID");
  }

  const event = await getEventByIdService(eventId);

  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: event,
  });
};



export const updateEventController = async (
  req: Request,
  res: Response,
) => {
  const eventId = Number(req.params.id);

  if (!Number.isInteger(eventId) || eventId <= 0) {
    throw new AppError(400, "Invalid event ID");
  }

  const validationResult =
    updateEventValidationSchema.safeParse(req.body);

  if (!validationResult.success) {
    throw new AppError(
      400,
      "Validation failed",
    );
  }

  if (!req.user) {
    throw new AppError(401, "You are not authorized");
  }

  const updatedEvent = await updateEventService(
    eventId,
    req.user.id,
    validationResult.data,
  );

  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: updatedEvent,
  });
};




export const deleteEventController = async (
  req: Request,
  res: Response,
) => {
  const eventId = Number(req.params.id);

  if (!Number.isInteger(eventId) || eventId <= 0) {
    throw new AppError(400, "Invalid event ID");
  }

  if (!req.user) {
    throw new AppError(401, "You are not authorized");
  }

  await deleteEventService(eventId, req.user.id);

  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
};