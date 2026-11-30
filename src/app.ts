import express from "express";
import authRouter from "./modules/auth/auth.route";
import globalErrorHandler from './middleware/globalErrorHandler';
import eventRoutes from "./modules/event/event.route";
import bookingRoutes from "./modules/booking/booking.route";


const app = express();

//middleware
app.use(express.json());


//root router
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "EventHive AIP is running.",
        data: "null",
    });
});


//auth router
app.use("/api/v1/auth", authRouter);

//event router
app.use("/api/v1/events", eventRoutes);

//booking router
app.use("/api/v1/bookings", bookingRoutes);


//global error handler
app.use(globalErrorHandler);

export default app;