
import { z } from "zod";

export const createEventValidationSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  category: z.string().min(1, "Category is required"),
  date: z.string().datetime({
    message: "Date must be a valid ISO datetime",
  }),
  location: z.string().min(1, "Location is required"),
  total_seats: z.number().int().positive(
    "Total seats must be a positive integer"
  ),
  price: z.number().min(0, "Price cannot be negative"),
});

export type CreateEventInput = z.infer<
  typeof createEventValidationSchema
>;




export const updateEventValidationSchema = z
  .object({
    title: z.string().min(1).optional(),
    description: z.string().min(1).optional(),
    category: z.string().min(1).optional(),
    date: z
      .string()
      .datetime({ message: "Date must be a valid ISO datetime" })
      .optional(),
    location: z.string().min(1).optional(),
    total_seats: z.number().int().positive().optional(),
    price: z.number().min(0).optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field is required",
    },
  );

export type UpdateEventInput = z.infer<
  typeof updateEventValidationSchema
>;