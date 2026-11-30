
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pool } from "./db.js";

const initializeDatabase = async (): Promise<void> => {
  try {
    const schemaPath = resolve(
      process.cwd(),
      "src/config/schema.sql"
    );

    const schema = await readFile(schemaPath, "utf-8");

    await pool.query(schema);

    console.log("Database tables created successfully");
  } catch (error) {
    console.error("Database initialization failed:", error);
    throw error;
  }
};

export default initializeDatabase;
