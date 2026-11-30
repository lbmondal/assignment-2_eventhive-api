
import { pool } from "../../config/db.js";

export type UserRole = "attendee" | "organizer";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export const findUserByEmail = async (
  email: string
): Promise<AuthUser | null> => {
  const result = await pool.query<AuthUser>(
    `SELECT id, name, email, role, created_at, updated_at
     FROM users
     WHERE email = $1`,
    [email]
  );

  return result.rows[0] ?? null;
};

export const createUser = async (
  name: string,
  email: string,
  passwordHash: string,
  role: UserRole = "attendee"
): Promise<AuthUser> => {
  const result = await pool.query<AuthUser>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, passwordHash, role]
  );

  return result.rows[0]!;
};



export interface LoginUser extends AuthUser {
  password: string;
}

export const findUserWithPasswordByEmail = async (
  email: string
): Promise<LoginUser | null> => {
  const result = await pool.query<LoginUser>(
    `SELECT id, name, email, password, role, created_at, updated_at
     FROM users
     WHERE email = $1`,
    [email]
  );

  return result.rows[0] ?? null;
};
