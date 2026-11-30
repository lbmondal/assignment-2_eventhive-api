
import { Router } from "express";
import auth from "../../middleware/auth";
import authorize from "../../middleware/authorize";

import { 
  createEventController, 
  getAllEventsController,
   getEventByIdController,
 } from "./event.controller";

const router = Router();

//get router
router.get("/", getAllEventsController);

//add id 
router.get("/:id", getEventByIdController);

//post router
router.post(
  "/",
  auth,
  authorize("organizer"),
  createEventController
);

export default router;
