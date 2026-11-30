
import { Router } from "express";
import auth from "../../middleware/auth";
import authorize from "../../middleware/authorize";

import { 
  createEventController, 
  getAllEventsController,
   getEventByIdController,
   updateEventController,
   deleteEventController,
 } from "./event.controller";

const router = Router();

//get router
router.get("/", getAllEventsController);

//add id 
router.get("/:id", getEventByIdController);

//patch route
router.patch(
  "/:id",
  auth,
  authorize("organizer"),
  updateEventController,
);

//delete route
router.delete(
  "/:id",
  auth,
  authorize("organizer"),
  deleteEventController,
);


//post router
router.post(
  "/",
  auth,
  authorize("organizer"),
  createEventController
);

export default router;
