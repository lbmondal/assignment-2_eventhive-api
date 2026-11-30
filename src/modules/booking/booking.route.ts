import { Router } from "express";

import auth from "../../middleware/auth";
import authorize from "../../middleware/authorize";

import { 
    createBookingController,
    getMyBookingsController,
 } from "./booking.controller";

const router = Router();



router.get(
  "/",
  auth,
  authorize("attendee", "organizer"),
  getMyBookingsController,
);



router.post(
  "/",
  auth,
  authorize("attendee", "organizer"),
  createBookingController,
);

export default router;