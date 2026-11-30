
import { pool } from "../../config/db";

import type { 
  CreateEventInput,
  UpdateEventInput,
 } from "./event.validation";


export interface EventRecord {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

export const createEvent = async (
  payload: CreateEventInput,
  organizerId: number
): Promise<EventRecord> => {
  const result = await pool.query<EventRecord>(
    `INSERT INTO events (
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING
      id,
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id,
      created_at,
      updated_at`,
    [
      payload.title,
      payload.description,
      payload.category,
      payload.date,
      payload.location,
      payload.total_seats,
      payload.price,
      organizerId,
    ]
  );

  return result.rows[0]!;
};



export const getAllEvents = async (search?: string): Promise<EventRecord[]> => {
  const searchTerm = search?.trim();

  if (searchTerm) {
    const result = await pool.query<EventRecord>(
      `SELECT
        id,
        title,
        description,
        category,
        date,
        location,
        total_seats,
        available_seats,
        price,
        organizer_id,
        created_at,
        updated_at
      FROM events
      WHERE title ILIKE $1
         OR description ILIKE $1
      ORDER BY created_at DESC`,
      [`%${searchTerm}%`]
    );

    return result.rows;
  }

  const result = await pool.query<EventRecord>(
    `SELECT
      id,
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id,
      created_at,
      updated_at
    FROM events
    ORDER BY created_at DESC`
  );

  return result.rows;
};



export interface EventDetails extends EventRecord {
  organizer: {
    id: number;
    name: string;
    email: string;
  };
}

export const getEventById = async (
  eventId: number
): Promise<EventDetails | null> => {
  const result = await pool.query<EventDetails>(
    `SELECT
      events.id,
      events.title,
      events.description,
      events.category,
      events.date,
      events.location,
      events.total_seats,
      events.available_seats,
      events.price,
      events.organizer_id,
      events.created_at,
      events.updated_at,
      json_build_object(
        'id', users.id,
        'name', users.name,
        'email', users.email
      ) AS organizer
    FROM events
    JOIN users ON events.organizer_id = users.id
    WHERE events.id = $1`,
    [eventId]
  );

  return result.rows[0] ?? null;
};



export const updateEvent = async (
  eventId: number,
  organizerId: number,
  payload: UpdateEventInput & {
    available_seats?: number;
  },
): Promise<EventRecord | null> => {
  const fields = Object.keys(payload);

  const values = Object.values(payload);

  const setClauses = fields.map(
    (field, index) => `${field} = $${index + 1}`,
  );

  setClauses.push("updated_at = NOW()");

  values.push(eventId, organizerId);

  const eventIdPosition = values.length - 1;
  const organizerIdPosition = values.length;

  const result = await pool.query<EventRecord>(
    `UPDATE events
     SET ${setClauses.join(", ")}
     WHERE id = $${eventIdPosition}
       AND organizer_id = $${organizerIdPosition}
     RETURNING id, title, description, category, date,
       location, total_seats, available_seats, price,
       organizer_id, created_at, updated_at`,
    values,
  );

  return result.rows[0] ?? null;
};



export const getConfirmedBookedTickets = async (
  eventId: number,
): Promise<number> => {
  const result = await pool.query<{ total: string }>(
    `SELECT COALESCE(SUM(tickets_booked), 0) AS total
     FROM bookings
     WHERE event_id = $1
       AND status = 'confirmed'`,
    [eventId],
  );

  return Number(result.rows[0]?.total ?? 0);
};



export const deleteEvent = async (
  eventId: number,
  organizerId: number,
): Promise<boolean> => {
  const result = await pool.query(
    `DELETE FROM events
     WHERE id = $1
       AND organizer_id = $2
     RETURNING id`,
    [eventId, organizerId],
  );

  return (result.rowCount ?? 0) > 0;
};