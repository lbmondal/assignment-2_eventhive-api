
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/server.ts
import "dotenv/config";

// src/app.ts
import express from "express";

// src/modules/auth/auth.route.ts
import { Router } from "express";

// src/errors/AppError.ts
var AppError = class extends Error {
  statusCode;
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.name = "AppError";
  }
};

// src/modules/auth/auth.service.ts
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// src/config/db.ts
import { Pool } from "pg";
import "dotenv/config";
var connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is missing in environment variables");
}
var pool = new Pool({
  connectionString,
  ssl: {
    rejectUnauthorized: false
  }
});
pool.on("error", (error) => {
  console.error("Unexpected database pool error:", error.message);
});

// src/modules/auth/auth.repository.ts
var findUserByEmail = async (email) => {
  const result = await pool.query(
    `SELECT id, name, email, role, created_at, updated_at
     FROM users
     WHERE email = $1`,
    [email]
  );
  return result.rows[0] ?? null;
};
var createUser = async (name, email, passwordHash, role = "attendee") => {
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, passwordHash, role]
  );
  return result.rows[0];
};
var findUserWithPasswordByEmail = async (email) => {
  const result = await pool.query(
    `SELECT id, name, email, password, role, created_at, updated_at
     FROM users
     WHERE email = $1`,
    [email]
  );
  return result.rows[0] ?? null;
};

// src/modules/auth/auth.service.ts
var signupUser = async (payload) => {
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
var loginUser = async (payload) => {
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
  const signOptions = {
    expiresIn
  };
  const token = jwt.sign(
    {
      id: user.id,
      role: user.role
    },
    jwtSecret,
    signOptions
  );
  const { password, ...userWithoutPassword } = user;
  return {
    token,
    user: userWithoutPassword
  };
};
var auth_service_default = signupUser;

// src/modules/auth/auth.validation.ts
import { z } from "zod";
var signupValidationSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["attendee", "organizer"]).optional()
});
var loginValidationSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required")
});

// src/modules/auth/auth.controller.ts
var signup = async (req, res) => {
  const validation = signupValidationSchema.safeParse(req.body);
  if (!validation.success) {
    throw new AppError(400, validation.error.issues[0]?.message ?? "Invalid request");
  }
  const user = await auth_service_default(validation.data);
  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: user
  });
};
var login = async (req, res) => {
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
    data: result
  });
};

// src/modules/auth/auth.route.ts
var router = Router();
router.post("/signup", signup);
router.post("/login", login);
var auth_route_default = router;

// src/middleware/globalErrorHandler.ts
var globalErrorHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message
    });
    return;
  }
  if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
    res.status(409).json({
      success: false,
      message: "Email already exists"
    });
    return;
  }
  console.error(error);
  res.status(500).json({
    success: false,
    message: "Internal server error"
  });
};
var globalErrorHandler_default = globalErrorHandler;

// src/modules/event/event.route.ts
import { Router as Router2 } from "express";

// src/middleware/auth.ts
import jwt2 from "jsonwebtoken";
var auth = (req, _res, next) => {
  try {
    const authorization = req.get("Authorization");
    if (!authorization) {
      throw new AppError(401, "You are not authorized");
    }
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : authorization.trim();
    if (!token) {
      throw new AppError(401, "You are not authorized");
    }
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new AppError(500, "JWT secret is not configured");
    }
    const decoded = jwt2.verify(token, jwtSecret);
    if (typeof decoded === "string" || typeof decoded.id !== "number" || decoded.role !== "attendee" && decoded.role !== "organizer") {
      throw new AppError(401, "Invalid token");
    }
    req.user = {
      id: decoded.id,
      role: decoded.role
    };
    next();
  } catch (error) {
    next(
      error instanceof AppError ? error : new AppError(401, "Invalid or expired token")
    );
  }
};
var auth_default = auth;

// src/middleware/authorize.ts
var authorize = (...allowedRoles) => {
  return (req, _res, next) => {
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
var authorize_default = authorize;

// src/modules/event/event.validation.ts
import { z as z2 } from "zod";
var createEventValidationSchema = z2.object({
  title: z2.string().min(1, "Title is required"),
  description: z2.string().min(1, "Description is required"),
  category: z2.string().min(1, "Category is required"),
  date: z2.string().datetime({
    message: "Date must be a valid ISO datetime"
  }),
  location: z2.string().min(1, "Location is required"),
  total_seats: z2.number().int().positive(
    "Total seats must be a positive integer"
  ),
  price: z2.number().min(0, "Price cannot be negative")
});
var updateEventValidationSchema = z2.object({
  title: z2.string().min(1).optional(),
  description: z2.string().min(1).optional(),
  category: z2.string().min(1).optional(),
  date: z2.string().datetime({ message: "Date must be a valid ISO datetime" }).optional(),
  location: z2.string().min(1).optional(),
  total_seats: z2.number().int().positive().optional(),
  price: z2.number().min(0).optional()
}).refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "At least one field is required"
  }
);

// src/modules/event/event.repository.ts
var createEvent = async (payload, organizerId) => {
  const result = await pool.query(
    `INSERT INTO events (
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING
      id,
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id,
      created_at,
      updated_at`,
    [
      payload.title,
      payload.description,
      payload.category,
      payload.date,
      payload.location,
      payload.total_seats,
      payload.price,
      organizerId
    ]
  );
  return result.rows[0];
};
var getAllEvents = async (search) => {
  const searchTerm = search?.trim();
  if (searchTerm) {
    const result2 = await pool.query(
      `SELECT
        id,
        title,
        description,
        category,
        date,
        location,
        total_seats,
        available_seats,
        price,
        organizer_id,
        created_at,
        updated_at
      FROM events
      WHERE title ILIKE $1
         OR description ILIKE $1
      ORDER BY created_at DESC`,
      [`%${searchTerm}%`]
    );
    return result2.rows;
  }
  const result = await pool.query(
    `SELECT
      id,
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id,
      created_at,
      updated_at
    FROM events
    ORDER BY created_at DESC`
  );
  return result.rows;
};
var getEventById = async (eventId) => {
  const result = await pool.query(
    `SELECT
      events.id,
      events.title,
      events.description,
      events.category,
      events.date,
      events.location,
      events.total_seats,
      events.available_seats,
      events.price,
      events.organizer_id,
      events.created_at,
      events.updated_at,
      json_build_object(
        'id', users.id,
        'name', users.name,
        'email', users.email
      ) AS organizer
    FROM events
    JOIN users ON events.organizer_id = users.id
    WHERE events.id = $1`,
    [eventId]
  );
  return result.rows[0] ?? null;
};
var updateEvent = async (eventId, organizerId, payload) => {
  const fields = Object.keys(payload);
  const values = Object.values(payload);
  const setClauses = fields.map(
    (field, index) => `${field} = $${index + 1}`
  );
  setClauses.push("updated_at = NOW()");
  values.push(eventId, organizerId);
  const eventIdPosition = values.length - 1;
  const organizerIdPosition = values.length;
  const result = await pool.query(
    `UPDATE events
     SET ${setClauses.join(", ")}
     WHERE id = $${eventIdPosition}
       AND organizer_id = $${organizerIdPosition}
     RETURNING id, title, description, category, date,
       location, total_seats, available_seats, price,
       organizer_id, created_at, updated_at`,
    values
  );
  return result.rows[0] ?? null;
};
var getConfirmedBookedTickets = async (eventId) => {
  const result = await pool.query(
    `SELECT COALESCE(SUM(tickets_booked), 0) AS total
     FROM bookings
     WHERE event_id = $1
       AND status = 'confirmed'`,
    [eventId]
  );
  return Number(result.rows[0]?.total ?? 0);
};
var deleteEvent = async (eventId, organizerId) => {
  const result = await pool.query(
    `DELETE FROM events
     WHERE id = $1
       AND organizer_id = $2
     RETURNING id`,
    [eventId, organizerId]
  );
  return (result.rowCount ?? 0) > 0;
};

// src/modules/event/event.service.ts
var createEventService = async (payload, organizerId) => {
  if (!organizerId) {
    throw new AppError(401, "Organizer authentication required");
  }
  const event = await createEvent(payload, organizerId);
  return {
    ...event,
    price: Number(event.price)
  };
};
var getAllEventsService = async (search) => {
  const events = await getAllEvents(search);
  return events.map((event) => ({
    ...event,
    price: Number(event.price)
  }));
};
var getEventByIdService = async (eventId) => {
  const event = await getEventById(eventId);
  if (!event) {
    throw new AppError(404, "Event not found");
  }
  return {
    ...event,
    price: Number(event.price)
  };
};
var updateEventService = async (eventId, organizerId, payload) => {
  const updatePayload = { ...payload };
  const existingEvent = await getEventById(eventId);
  if (!existingEvent) {
    throw new AppError(404, "Event not found");
  }
  if (existingEvent.organizer_id !== organizerId) {
    throw new AppError(
      403,
      "You are not allowed to update this event"
    );
  }
  if (payload.total_seats !== void 0) {
    const bookedTickets = await getConfirmedBookedTickets(eventId);
    if (payload.total_seats < bookedTickets) {
      throw new AppError(
        400,
        "Total seats cannot be less than confirmed booked tickets"
      );
    }
    updatePayload.available_seats = payload.total_seats - bookedTickets;
  }
  const updatedEvent = await updateEvent(
    eventId,
    organizerId,
    updatePayload
  );
  if (!updatedEvent) {
    throw new AppError(404, "Event not found");
  }
  return {
    ...updatedEvent,
    price: Number(updatedEvent.price)
  };
};
var deleteEventService = async (eventId, organizerId) => {
  const existingEvent = await getEventById(eventId);
  if (!existingEvent) {
    throw new AppError(404, "Event not found");
  }
  if (existingEvent.organizer_id !== organizerId) {
    throw new AppError(
      403,
      "You are not allowed to delete this event"
    );
  }
  const bookedTickets = await getConfirmedBookedTickets(eventId);
  if (bookedTickets > 0) {
    throw new AppError(
      400,
      "Cannot delete event with confirmed bookings"
    );
  }
  const deleted = await deleteEvent(eventId, organizerId);
  if (!deleted) {
    throw new AppError(404, "Event not found");
  }
};

// src/modules/event/event.controller.ts
var createEventController = async (req, res) => {
  const parsedData = createEventValidationSchema.safeParse(req.body);
  if (!parsedData.success) {
    throw new AppError(
      400,
      parsedData.error.issues[0]?.message ?? "Invalid event data"
    );
  }
  if (!req.user) {
    throw new AppError(401, "You must be logged in");
  }
  const event = await createEventService(
    parsedData.data,
    req.user.id
  );
  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: event
  });
};
var getAllEventsController = async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search : void 0;
  const events = await getAllEventsService(search);
  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events
  });
};
var getEventByIdController = async (req, res) => {
  const eventId = Number(req.params.id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    throw new AppError(400, "Invalid event ID");
  }
  const event = await getEventByIdService(eventId);
  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: event
  });
};
var updateEventController = async (req, res) => {
  const eventId = Number(req.params.id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    throw new AppError(400, "Invalid event ID");
  }
  const validationResult = updateEventValidationSchema.safeParse(req.body);
  if (!validationResult.success) {
    throw new AppError(
      400,
      "Validation failed"
    );
  }
  if (!req.user) {
    throw new AppError(401, "You are not authorized");
  }
  const updatedEvent = await updateEventService(
    eventId,
    req.user.id,
    validationResult.data
  );
  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: updatedEvent
  });
};
var deleteEventController = async (req, res) => {
  const eventId = Number(req.params.id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    throw new AppError(400, "Invalid event ID");
  }
  if (!req.user) {
    throw new AppError(401, "You are not authorized");
  }
  await deleteEventService(eventId, req.user.id);
  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null
  });
};

// src/modules/event/event.route.ts
var router2 = Router2();
router2.get("/", getAllEventsController);
router2.get("/:id", getEventByIdController);
router2.patch(
  "/:id",
  auth_default,
  authorize_default("organizer"),
  updateEventController
);
router2.delete(
  "/:id",
  auth_default,
  authorize_default("organizer"),
  deleteEventController
);
router2.post(
  "/",
  auth_default,
  authorize_default("organizer"),
  createEventController
);
var event_route_default = router2;

// src/modules/booking/booking.route.ts
import { Router as Router3 } from "express";

// src/modules/booking/booking.repository.ts
var createBookingTransaction = async (attendeeId, payload) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      `SELECT id, organizer_id, date, available_seats, price
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [payload.event_id]
    );
    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (event.organizer_id === attendeeId) {
      throw new AppError(
        403,
        "You cannot book your own event"
      );
    }
    if (new Date(event.date).getTime() < Date.now()) {
      throw new AppError(
        400,
        "Cannot book a past event"
      );
    }
    if (event.available_seats < payload.tickets_booked) {
      throw new AppError(
        400,
        "Not enough available seats"
      );
    }
    const totalPrice = Number(event.price) * payload.tickets_booked;
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1,
           updated_at = NOW()
       WHERE id = $2`,
      [payload.tickets_booked, event.id]
    );
    const bookingResult = await client.query(
      `INSERT INTO bookings
       (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING *`,
      [
        event.id,
        attendeeId,
        payload.tickets_booked,
        totalPrice
      ]
    );
    await client.query("COMMIT");
    return bookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var getMyBookings = async (attendeeId) => {
  const result = await pool.query(
    `SELECT
       bookings.id,
       bookings.event_id,
       bookings.attendee_id,
       bookings.tickets_booked,
       bookings.total_price,
       bookings.status,
       bookings.created_at,
       bookings.updated_at,
       json_build_object(
         'id', events.id,
         'title', events.title,
         'date', events.date,
         'location', events.location
       ) AS event
     FROM bookings
     JOIN events ON bookings.event_id = events.id
     WHERE bookings.attendee_id = $1
     ORDER BY bookings.created_at DESC`,
    [attendeeId]
  );
  return result.rows;
};
var cancelBookingTransaction = async (bookingId, attendeeId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const bookingResult = await client.query(
      `SELECT
         bookings.id,
         bookings.event_id,
         bookings.attendee_id,
         bookings.tickets_booked,
         bookings.status,
         events.date
       FROM bookings
       JOIN events ON bookings.event_id = events.id
       WHERE bookings.id = $1
       FOR UPDATE OF bookings`,
      [bookingId]
    );
    const booking = bookingResult.rows[0];
    if (!booking) {
      throw new AppError(404, "Booking not found");
    }
    if (booking.attendee_id !== attendeeId) {
      throw new AppError(
        403,
        "You are not allowed to cancel this booking"
      );
    }
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking already cancelled");
    }
    if (new Date(booking.date).getTime() < Date.now()) {
      throw new AppError(
        400,
        "Cannot cancel booking for a past event"
      );
    }
    await client.query(
      `UPDATE bookings
       SET status = 'cancelled',
           updated_at = NOW()
       WHERE id = $1`,
      [booking.id]
    );
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
    );
    await client.query("COMMIT");
    return booking;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

// src/modules/booking/booking.service.ts
var createBookingService = async (attendeeId, payload) => {
  const booking = await createBookingTransaction(
    attendeeId,
    payload
  );
  return {
    ...booking,
    total_price: Number(booking.total_price)
  };
};
var getMyBookingsService = async (attendeeId) => {
  const bookings = await getMyBookings(attendeeId);
  return bookings.map((booking) => ({
    ...booking,
    total_price: Number(booking.total_price)
  }));
};
var cancelBookingService = async (bookingId, attendeeId) => {
  return await cancelBookingTransaction(
    bookingId,
    attendeeId
  );
};

// src/modules/booking/booking.validation.ts
import { z as z3 } from "zod";
var createBookingValidationSchema = z3.object({
  event_id: z3.number().int().positive(),
  tickets_booked: z3.number().int().positive()
});

// src/modules/booking/booking.controller.ts
var createBookingController = async (req, res) => {
  const validationResult = createBookingValidationSchema.safeParse(req.body);
  if (!validationResult.success) {
    throw new AppError(400, "Validation failed");
  }
  if (!req.user) {
    throw new AppError(401, "You are not authorized");
  }
  const booking = await createBookingService(
    req.user.id,
    validationResult.data
  );
  res.status(201).json({
    success: true,
    message: "Booking created successfully",
    data: booking
  });
};
var getMyBookingsController = async (req, res) => {
  if (!req.user) {
    throw new AppError(401, "You are not authorized");
  }
  const bookings = await getMyBookingsService(req.user.id);
  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings
  });
};
var cancelBookingController = async (req, res) => {
  const bookingId = Number(req.params.id);
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    throw new AppError(400, "Invalid booking ID");
  }
  if (!req.user) {
    throw new AppError(401, "You are not authorized");
  }
  await cancelBookingService(
    bookingId,
    req.user.id
  );
  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: null
  });
};

// src/modules/booking/booking.route.ts
var router3 = Router3();
router3.get(
  "/",
  auth_default,
  authorize_default("attendee", "organizer"),
  getMyBookingsController
);
router3.post(
  "/",
  auth_default,
  authorize_default("attendee", "organizer"),
  createBookingController
);
var booking_route_default = router3;
router3.patch(
  "/:id/cancel",
  auth_default,
  authorize_default("attendee", "organizer"),
  cancelBookingController
);

// src/app.ts
var app = express();
app.use(express.json());
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "EventHive AIP is running.",
    data: "null"
  });
});
app.use("/api/v1/auth", auth_route_default);
app.use("/api/v1/events", event_route_default);
app.use("/api/v1/bookings", booking_route_default);
app.use(globalErrorHandler_default);
var app_default = app;

// src/config/init_db.ts
import { readFile } from "fs/promises";
import { resolve } from "path";
var initializeDatabase = async () => {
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
var init_db_default = initializeDatabase;

// src/server.ts
var PORT = Number(process.env.PORT) || 5e3;
var startServer = async () => {
  try {
    await init_db_default();
    app_default.listen(PORT, () => {
      console.log(`EventHive API running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};
startServer();
//# sourceMappingURL=server.js.map