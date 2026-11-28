import "dotenv/config";
import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;

if(!connectionString){
    throw new Error("DATABASE_URL is not defined in environment variables");
}

export const pool = new Pool({
    connectionString,
    // ssl:
    // process.env.DATABASE_SSL === "true" ? {rejectUnauthorized: false} : false,
});

export const connectDB = async(): Promise<void> => {
    try{
        await pool.query("SELECT 1");

        console.log("PostgreSQL connected successfully!");
    }catch(error){
        console.error("Database connection failed: ", error);
        throw error;
    }
};