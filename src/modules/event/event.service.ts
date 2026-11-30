
import AppError from "../../errors/AppError.js";
import type { CreateEventInput } from "./event.validation.js";
import { createEvent } from "./event.repository.js";

export const createEventService = async (
  payload: CreateEventInput,
  organizerId: number
) => {
  if (!organizerId) {
    throw new AppError(401, "Organizer authentication required");
  }

  const event = await createEvent(payload, organizerId);

  return {
    ...event,
    price: Number(event.price),
  };
};
