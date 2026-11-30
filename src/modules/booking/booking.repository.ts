import { pool } from "../../config/db";
import AppError from "../../errors/AppError";
import type { CreateBookingInput } from "./booking.validation";

export const createBookingTransaction = async (
  attendeeId: number,
  payload: CreateBookingInput,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Event row lock 
    const eventResult = await client.query<{
      id: number;
      organizer_id: number;
      date: Date;
      available_seats: number;
      price: string;
    }>(
      `SELECT id, organizer_id, date, available_seats, price
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [payload.event_id],
    );

    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    // 2. Own Event booking not allow
    if (event.organizer_id === attendeeId) {
      throw new AppError(
        403,
        "You cannot book your own event",
      );
    }

    // 3. Past Event booking not allow
    if (new Date(event.date).getTime() < Date.now()) {
      throw new AppError(
        400,
        "Cannot book a past event",
      );
    }

    // 4. check abalabel seat
    if (event.available_seats < payload.tickets_booked) {
      throw new AppError(
        400,
        "Not enough available seats",
      );
    }

    // 5. Total price calculate
    const totalPrice =
      Number(event.price) * payload.tickets_booked;

    // 6. Seat (-)
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1,
           updated_at = NOW()
       WHERE id = $2`,
      [payload.tickets_booked, event.id],
    );

    // 7. Create Booking 
    const bookingResult = await client.query(
      `INSERT INTO bookings
       (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING *`,
      [
        event.id,
        attendeeId,
        payload.tickets_booked,
        totalPrice,
      ],
    );

    // 8. Transaction Success
    await client.query("COMMIT");

    return bookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};




export const getMyBookings = async (
  attendeeId: number,
) => {
  const result = await pool.query(
    `SELECT
       bookings.id,
       bookings.event_id,
       bookings.attendee_id,
       bookings.tickets_booked,
       bookings.total_price,
       bookings.status,
       bookings.created_at,
       bookings.updated_at,
       json_build_object(
         'id', events.id,
         'title', events.title,
         'date', events.date,
         'location', events.location
       ) AS event
     FROM bookings
     JOIN events ON bookings.event_id = events.id
     WHERE bookings.attendee_id = $1
     ORDER BY bookings.created_at DESC`,
    [attendeeId],
  );

  return result.rows;
};





export const cancelBookingTransaction = async (
  bookingId: number,
  attendeeId: number,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Booking ও Event তথ্য lock করে পড়া
    const bookingResult = await client.query<{
      id: number;
      event_id: number;
      attendee_id: number;
      tickets_booked: number;
      status: "confirmed" | "cancelled";
      date: Date;
    }>(
      `SELECT
         bookings.id,
         bookings.event_id,
         bookings.attendee_id,
         bookings.tickets_booked,
         bookings.status,
         events.date
       FROM bookings
       JOIN events ON bookings.event_id = events.id
       WHERE bookings.id = $1
       FOR UPDATE OF bookings`,
      [bookingId],
    );

    const booking = bookingResult.rows[0];

    if (!booking) {
      throw new AppError(404, "Booking not found");
    }

    // 2. Booking-এর owner কি না
    if (booking.attendee_id !== attendeeId) {
      throw new AppError(
        403,
        "You are not allowed to cancel this booking",
      );
    }

    // 3. Already cancelled কি না
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking already cancelled");
    }

    // 4. Event past কি না
    if (new Date(booking.date).getTime() < Date.now()) {
      throw new AppError(
        400,
        "Cannot cancel booking for a past event",
      );
    }

    // 5. Booking status cancelled করা
    await client.query(
      `UPDATE bookings
       SET status = 'cancelled',
           updated_at = NOW()
       WHERE id = $1`,
      [booking.id],
    );

    // 6. Event-এর seat ফিরিয়ে দেওয়া
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id],
    );

    // 7. Transaction সফল
    await client.query("COMMIT");

    return booking;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};