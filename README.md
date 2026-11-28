# Hotel Reservation Backend

For a concise project and system-analysis report, see [SYSTEM_ANALYSIS.md](SYSTEM_ANALYSIS.md).

NestJS backend foundation for the Hotel Room Reservation and Management System. This first implementation slice includes customer registration, login, JWT protected account lookup, MySQL/TypeORM setup, request validation, and basic rate limiting.

## Requirements

- Node.js 20.19+ on the 20.x line, 22.12+ on the 22.x line, or 24+
- MySQL 8 or a compatible MySQL server
- npm

## Local setup

1. Create a MySQL database named `hotel_reservation` (or change `DB_DATABASE`).
2. Copy `.env.example` to `.env`.
3. Set the database connection values. Replace `JWT_SECRET` with a random secret of at least 32 bytes. For example, run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and paste the output into `.env`.
4. Install dependencies with `npm install`.
5. Start the development server with `npm run start:dev`.

The API uses the `/api/v1` prefix. The current implementation exposes 22 routes:

| Method | Route | Access |
|---|---|---|
| POST | `/api/v1/auth/register` | Public |
| POST | `/api/v1/auth/login` | Public |
| GET | `/api/v1/auth/me` | Bearer JWT required |
| GET | `/api/v1/room-types` | Public |
| POST | `/api/v1/room-types` | Admin |
| GET | `/api/v1/room-types/:id` | Public |
| PATCH | `/api/v1/room-types/:id` | Admin |
| DELETE | `/api/v1/room-types/:id` | Admin; only when no rooms use it |
| GET | `/api/v1/rooms` | Public |
| POST | `/api/v1/rooms` | Staff or Admin |
| GET | `/api/v1/rooms/:id` | Public |
| PATCH | `/api/v1/rooms/:id` | Staff or Admin |
| DELETE | `/api/v1/rooms/:id` | Admin; only when there is no reservation history |
| GET | `/api/v1/rooms/availability?checkInDate=YYYY-MM-DD&checkOutDate=YYYY-MM-DD&guests=2` | Public |
| POST | `/api/v1/reservations` | Customer with Bearer JWT |
| GET | `/api/v1/reservations` | Customer sees own; Staff/Admin see all |
| GET | `/api/v1/reservations/:id` | Owner, Staff, or Admin |
| PATCH | `/api/v1/reservations/:id` | Owner may change dates/guest count; Staff/Admin may also change status |
| DELETE | `/api/v1/reservations/:id` | Owner, Staff, or Admin; cancels reservation |
| POST | `/api/v1/reservations/:id/payments` | Staff or Admin |
| GET | `/api/v1/reservations/:id/payments` | Reservation owner, Staff, or Admin |
| GET | `/api/v1/payments/:id` | Reservation owner, Staff, or Admin |

Registration accepts `email`, `password`, `firstName`, `lastName`, and optional `phone`. Passwords must be at least 8 characters and include uppercase, lowercase, and numeric characters. Login accepts `email` and `password`. Login returns an `accessToken`; send it as `Authorization: Bearer <accessToken>` to `/api/v1/auth/me`. Public signup always creates a customer account; staff and admin accounts must be provisioned by an administrator.

## Postman

Import `postman/collections/HRRMS.postman_collection.json` and `postman/environments/HRRMS.local.postman_environment.json`. Start the API and select the **HRRMS Local** environment. Provide provisioned staff/admin bearer tokens for the protected management requests; the signup and login requests create and save a test customer token automatically. Run the collection from top to bottom. The collection checks expected response codes, creates future booking dates automatically, and expects deletion of rooms with reservation history and room types still in use to return `409 Conflict`.

The Postman collection was run locally: all 22 requests and 33 assertions passed. The local database snapshot is exported to `exports/hotel_reservation.sql`. It is intentionally excluded from Git because it may contain account and customer data. The design document PDF is `DESIGN_DOCUMENTATION.pdf`; regenerate it with `node scripts/render-design-pdf.mjs` when Microsoft Edge is installed.

`DB_SYNCHRONIZE=true` is intended only for local development. It lets TypeORM create/update the initial tables from entities. Keep it false in production and use reviewed migrations instead. No real database password or JWT secret belongs in Git.

## Current implementation scope

The backend currently has 22 routes covering authentication, room types, rooms, availability search, reservations, and payment records. Reservations validate date ranges, guest capacity, and overlapping bookings; totals are calculated from the room type's nightly price. Customer access is limited to their own reservations and payments. Payment records can be created by staff or admins. Staff and admin accounts must currently be provisioned outside public signup. Front-desk operations, reports, email notifications, and a production migration workflow remain future work.
