import { 
    createBookingTransaction,
    getMyBookings, 
    cancelBookingTransaction,
} from "./booking.repository";

import type { CreateBookingInput } from "./booking.validation";



export const createBookingService = async (
  attendeeId: number,
  payload: CreateBookingInput,
) => {
  const booking = await createBookingTransaction(
    attendeeId,
    payload,
  );

  return {
    ...booking,
    total_price: Number(booking.total_price),
  };
};





export const getMyBookingsService = async (
  attendeeId: number,
) => {
  const bookings = await getMyBookings(attendeeId);

  return bookings.map((booking) => ({
    ...booking,
    total_price: Number(booking.total_price),
  }));
};


export const cancelBookingService = async (
  bookingId: number,
  attendeeId: number,
) => {
  return await cancelBookingTransaction(
    bookingId,
    attendeeId,
  );
};