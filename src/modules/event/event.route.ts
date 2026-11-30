
import { Router } from "express";
import { auth } from "../../middleware/auth.js";
import { authorize } from "../../middleware/authorize.js";
import { createEventController } from "./event.controller.js";

const router = Router();

router.post(
  "/",
  auth,
  authorize("organizer"),
  createEventController
);

export default router;
