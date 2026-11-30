
import type { Request, Response } from "express";
import AppError from "../../errors/AppError";
import signupUser from "./auth.service";

import { 
    signupValidationSchema, 
    loginValidationSchema 
} from "./auth.validation";

import { loginUser } from './auth.service';


export const signup = async (
  req: Request,
  res: Response
): Promise<void> => {
  const validation = signupValidationSchema.safeParse(req.body);

  if (!validation.success) {
    throw new AppError(400, validation.error.issues[0]?.message ?? "Invalid request");
  }

  const user = await signupUser(validation.data);

  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: user,
  });
};



export const login = async (
  req: Request,
  res: Response
): Promise<void> => {
  const validation = loginValidationSchema.safeParse(req.body);

  if (!validation.success) {
    throw new AppError(
      400,
      validation.error.issues[0]?.message ?? "Invalid request"
    );
  }

  const result = await loginUser(validation.data);

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: result,
  });
};
