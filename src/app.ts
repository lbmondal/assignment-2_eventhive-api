import express, { request, response } from "express";
import { success } from "zod";

const app = express();


//middleware
app.use(express.json());


//root route create
app.get("/", (req = request, res = response) => {
    res.status(200).json({
            success: true,
            message: "EventHive API is running!"
        });
});

export default app;