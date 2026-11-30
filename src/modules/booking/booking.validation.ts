import { z } from "zod";

export const createBookingValidationSchema = z.object({
  event_id: z.number().int().positive(),
  tickets_booked: z.number().int().positive(),
});

export type CreateBookingInput = z.infer<
  typeof createBookingValidationSchema
>;