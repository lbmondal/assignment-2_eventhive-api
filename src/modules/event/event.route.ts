
import { Router } from "express";
import auth from "../../middleware/auth";
import authorize from "../../middleware/authorize";
import { createEventController } from "./event.controller";

const router = Router();

router.post(
  "/",
  auth,
  authorize("organizer"),
  createEventController
);

export default router;
