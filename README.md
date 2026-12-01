# Assignment-2_EventHive-API

# EventHive API

EventHive API একটি ইভেন্ট ব্যবস্থাপনা ও টিকিট বুকিং REST API। এটি Node.js, Express 5, TypeScript এবং PostgreSQL ব্যবহার করে তৈরি করা হয়েছে।

এই API-এর মাধ্যমে ব্যবহারকারীরা অ্যাকাউন্ট তৈরি ও লগইন করতে পারবেন। Organizer-রা ইভেন্ট তৈরি, আপডেট ও পরিচালনা করতে পারবেন। Attendee-রা ইভেন্টের টিকিট বুক করতে এবং প্রয়োজন হলে বুকিং বাতিল করতে পারবেন।

## প্রধান বৈশিষ্ট্য

- ব্যবহারকারীর Signup ও Login ব্যবস্থা
- Password নিরাপদে Hash করে সংরক্ষণ
- JWT-ভিত্তিক Authentication
- Role-based Authorization (`attendee`, `organizer`)
- Event Create, Show, Find, Updeat and delete
- Organizer-এর Event Ownership যাচাই
- টিকিট বুকিং ও সিট সংখ্যা যাচাই
- বুকিং বাতিল করলে আসন পুনরায় Available করা
- PostgreSQL Database ও Parameterized SQL Query
- Database Transaction ব্যবহার করে নিরাপদ Booking ও Cancellation
- Zod ব্যবহার করে Input Validation
- Centralized Error Handling

## ব্যবহৃত প্রযুক্তি

- Node.js
- Express 5
- TypeScript
- PostgreSQL
- pg — PostgreSQL Connection Pool
- jsonwebtoken — JWT Authentication
- bcrypt — Password Hashing
- Zod — Data Validation
- dotenv — Environment Variables
- tsup — Production Build

## Project Structure

|src/
    |config/
        |db.ts
        |init_db.ts
        |schema.sql
    |errors/
        |AppError.ts
    |middleware/
        |auth.ts
        |authorize.ts
        |globalErrorHandler.ts
    |modules/
        |auth/
            |auth.controller.ts
            |auth.repository.ts
            |auth.routs.ts
            |auth.service.ts
            |auth.validation.ts
        |booking/
            |booking.controller.ts
            |booking.repository.ts
            |booking.routs.ts
            |booking.service.ts
            |booking.validation.ts
        |event/
            |event.controller.ts
            |event.repository.ts
            |event.routs.ts
            |event.services.ts
            |event.validation.ts
    |types/
        |express/
            |index.d.ts
            
|app.ts
|server.ts


প্রতিটি Module-এ নিচের Layered Architecture অনুসরণ করা হয়েছে:

**Route → Controller → Service → Repository**

- **Route:** API Endpoint এবং Middleware নির্ধারণ করে।
- **Controller:** Request গ্রহণ করে এবং Response পাঠায়।
- **Service:** Application-এর Business Logic পরিচালনা করে।
- **Repository:** Database Query সম্পাদন করে।


API পাওয়া যাবে:

`http://localhost:5000`

## Available Scripts

| Command 

 `npm run dev` : Development Server চালু করে 
 `npm run typecheck` : TypeScript-এর Type Error পরীক্ষা করে 
 `npm run build` : Production Build তৈরি করে 
 `npm start` : Production Build চালু করে 
 `npm run db:migrate` : Database Schema Initialize করে 

## API Documentation

Base URL:

`/api/v1`

### Authentication API

Method : POST | Endpoint: /auth/signup | Access: Public | Activities: নতুন User তৈরি
Method : POST | Endpoint: /auth/login | Access: Public | Activities: Login করে JWT Token পাওয়া

Signup-এর সময় `name`, `email`, `password` এবং Optional `role` পাঠাতে হবে।

Available Role:

- `attendee`
- `organizer`

Role না দিলে Default Role হবে `attendee`।

### Event API

Method : POST | Endpoint: `/events` | Access: Organizer | Activities: নতুন Event তৈরি
Method : GET | Endpoint: `/events` | Access: Public | Activities: সব Event দেখা
Method : GET | Endpoint: `/events/:id` | Access: Public | Activities: নির্দিষ্ট Event-এর বিস্তারিত দেখা 
Method : PATCH | Endpoint: `/events/:id` | Access: Event Owner | Activities: Event Update
Method : DELETE | Endpoint: `/events/:id` | Access: Event Owner | Activities: Event Delete



Event-এর Title অথবা Description দিয়ে Search করা যায়।

উদাহরণ:

`GET /api/v1/events?search=technology`

### Booking API

 Method: POST | Endpoint: `/bookings` | Access: Authenticated User | Activities: Event-এর Ticket বুক করা |
 Method: GET | Endpoint: `/bookings` | Access: Authenticated User | Activities: নিজের Booking দেখা |
 Method: PATCH | Endpoint: `/bookings/:id/cancel` | Access: Booking Owner | Activities: Booking বাতিল করা |

Booking করার সময় Event-এর Available Seat যাচাই করা হয়। Booking ও Cancellation-এর ক্ষেত্রে Database Transaction ব্যবহার করা হয়েছে, যাতে আসনসংখ্যা সঠিক থাকে।

## Authentication

Protected API ব্যবহার করার জন্য Request Header-এ JWT Token পাঠাতে হবে।

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

Role-based Middleware ব্যবহার করে নির্দিষ্ট Role-এর User-কে অনুমতি দেওয়া হয়।

## Response Format

### সফল Response

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": []
}
```

### Error Response

```json
{
  "success": false,
  "message": "An error occurred"
}
```

Validation Error হলে Response-এ অতিরিক্ত `errors` Field থাকতে পারে।

## Database

এই Project-এ PostgreSQL Database ব্যবহার করা হয়েছে।

প্রধান তিনটি Table:

- `users` — ব্যবহারকারীর তথ্য সংরক্ষণ 
- `events` — ইভেন্টের তথ্য সংরক্ষণ 
- `bookings` — টিকিট বুকিংয়ের তথ্য সংরক্ষণ 

SQL Injection প্রতিরোধে Parameterized SQL Query ব্যবহার করা হয়েছে।

## Deployment

**Live API URL:** Deployment সম্পন্ন হলে এখানে Live API Link যুক্ত করো।


