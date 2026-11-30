import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import AppError from "../../errors/AppError";

import {
  createUser,
  findUserByEmail,
  findUserWithPasswordByEmail,
} from "./auth.repository";

import type {
  SignupInput,
  LoginInput,
} from "./auth.validation";



const signupUser = async (payload: SignupInput) => {
  const existingUser = await findUserByEmail(payload.email);

  if (existingUser) {
    throw new AppError(409, "Email already exists");
  }

  const passwordHash = await bcrypt.hash(payload.password, 10);

  const newUser = await createUser(
    payload.name,
    payload.email,
    passwordHash,
    payload.role ?? "attendee"
  );

  return newUser;
};





export const loginUser = async (payload: LoginInput) => {
  const user = await findUserWithPasswordByEmail(payload.email);

  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  const isPasswordMatched = await bcrypt.compare(
    payload.password,
    user.password
  );

  if (!isPasswordMatched) {
    throw new AppError(401, "Invalid email or password");
  }

  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new AppError(500, "JWT secret is not configured");
  }

const expiresIn = process.env.JWT_EXPIRES_IN ?? "1d";

const signOptions: jwt.SignOptions = {
  expiresIn: expiresIn as NonNullable<
    jwt.SignOptions["expiresIn"]
  >,
};

const token = jwt.sign(
  {
    id: user.id,
    role: user.role,
  },
  jwtSecret,
  signOptions
);

const { password, ...userWithoutPassword } = user;

  return {
    token,
    user: userWithoutPassword,
  };
};



export default signupUser;
