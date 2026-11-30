import type { Request, Response } from "express";

import AppError from "../../errors/AppError";

import { 
    createBookingService,
    getMyBookingsService,
    cancelBookingService,
 } from "./booking.service";

import { createBookingValidationSchema } from "./booking.validation";

export const createBookingController = async (
  req: Request,
  res: Response,
) => {
  const validationResult =
    createBookingValidationSchema.safeParse(req.body);

  if (!validationResult.success) {
    throw new AppError(400, "Validation failed");
  }

  if (!req.user) {
    throw new AppError(401, "You are not authorized");
  }

  const booking = await createBookingService(
    req.user.id,
    validationResult.data,
  );

  res.status(201).json({
    success: true,
    message: "Booking created successfully",
    data: booking,
  });
};





export const getMyBookingsController = async (
  req: Request,
  res: Response,
) => {
  if (!req.user) {
    throw new AppError(401, "You are not authorized");
  }

  const bookings = await getMyBookingsService(req.user.id);

  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
};





export const cancelBookingController = async (
  req: Request,
  res: Response,
) => {
  const bookingId = Number(req.params.id);

  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    throw new AppError(400, "Invalid booking ID");
  }

  if (!req.user) {
    throw new AppError(401, "You are not authorized");
  }

  await cancelBookingService(
    bookingId,
    req.user.id,
  );

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: null,
  });
};