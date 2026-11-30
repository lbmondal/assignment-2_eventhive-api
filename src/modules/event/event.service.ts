
import AppError from "../../errors/AppError.js";
import type { CreateEventInput } from "./event.validation.js";

import { 
  createEvent,  
  getAllEvents,
  getEventById,
} from "./event.repository.js";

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


export const getAllEventsService = async (search?: string) => {
  const events = await getAllEvents(search);

  return events.map((event) => ({
    ...event,
    price: Number(event.price),
  }));
};



export const getEventByIdService = async (eventId: number) => {
  const event = await getEventById(eventId);

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  return {
    ...event,
    price: Number(event.price),
  };
};
