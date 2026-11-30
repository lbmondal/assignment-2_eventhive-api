
import AppError from "../../errors/AppError";

import type { 
  CreateEventInput,
  UpdateEventInput,
 } from "./event.validation";

import { 
  createEvent,  
  getAllEvents,
  getEventById,
  updateEvent,
  getConfirmedBookedTickets,
  deleteEvent,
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






export const updateEventService = async (
  eventId: number,
  organizerId: number,
  payload: UpdateEventInput,
) => {

  const updatePayload: UpdateEventInput & {
  available_seats?: number;
} = { ...payload };

  const existingEvent = await getEventById(eventId);

  if (!existingEvent) {
    throw new AppError(404, "Event not found");
  }

  if (existingEvent.organizer_id !== organizerId) {
    throw new AppError(
      403,
      "You are not allowed to update this event",
    );
  }

  if (payload.total_seats !== undefined) {
    const bookedTickets =
      await getConfirmedBookedTickets(eventId);

    if (payload.total_seats < bookedTickets) {
      throw new AppError(
        400,
        "Total seats cannot be less than confirmed booked tickets",
      );
    }

   updatePayload.available_seats =
      payload.total_seats - bookedTickets;
  }

  const updatedEvent = await updateEvent(
    eventId,
    organizerId,
    updatePayload,
  );

  if (!updatedEvent) {
    throw new AppError(404, "Event not found");
  }

  return {
    ...updatedEvent,
    price: Number(updatedEvent.price),
  };
};



export const deleteEventService = async (
  eventId: number,
  organizerId: number,
) => {
  const existingEvent = await getEventById(eventId);

  if (!existingEvent) {
    throw new AppError(404, "Event not found");
  }

  if (existingEvent.organizer_id !== organizerId) {
    throw new AppError(
      403,
      "You are not allowed to delete this event",
    );
  }

  const bookedTickets =
    await getConfirmedBookedTickets(eventId);

  if (bookedTickets > 0) {
    throw new AppError(
      400,
      "Cannot delete event with confirmed bookings",
    );
  }

  const deleted = await deleteEvent(eventId, organizerId);

  if (!deleted) {
    throw new AppError(404, "Event not found");
  }
};