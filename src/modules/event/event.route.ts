
import { Router } from "express";
import auth from "../../middleware/auth";
import authorize from "../../middleware/authorize";

import { 
  createEventController, 
  getAllEventsController,
   getEventByIdController,
   updateEventController,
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


//post router
router.post(
  "/",
  auth,
  authorize("organizer"),
  createEventController
);

export default router;
