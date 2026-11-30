
import type {
  Request,
  Response,
  NextFunction,
} from "express";
import jwt from "jsonwebtoken";
import AppError from "../errors/AppError.js";

const auth = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  try {
    const authorization = req.get("Authorization");

    if (!authorization) {
      throw new AppError(401, "You are not authorized");
    }

    const token = authorization.startsWith("Bearer ")
      ? authorization.slice(7).trim()
      : authorization.trim();

    if (!token) {
      throw new AppError(401, "You are not authorized");
    }

    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw new AppError(500, "JWT secret is not configured");
    }

    const decoded = jwt.verify(token, jwtSecret);

    if (
      typeof decoded === "string" ||
      typeof decoded.id !== "number" ||
      (decoded.role !== "attendee" &&
        decoded.role !== "organizer")
    ) {
      throw new AppError(401, "Invalid token");
    }

    req.user = {
      id: decoded.id,
      role: decoded.role,
    };

    next();
  } catch (error) {
    next(
      error instanceof AppError
        ? error
        : new AppError(401, "Invalid or expired token")
    );
  }
};

export default auth;
