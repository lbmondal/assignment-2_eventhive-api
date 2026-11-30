
import type {
  Request,
  Response,
  NextFunction,
} from "express";
import AppError from "../errors/AppError.js";

const authorize = (...allowedRoles: Array<"attendee" | "organizer">) => {
  return (
    req: Request,
    _res: Response,
    next: NextFunction
  ): void => {
    if (!req.user) {
      next(new AppError(401, "You are not authorized"));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          403,
          "You do not have permission to access this resource"
        )
      );
      return;
    }

    next();
  };
};

export default authorize;
