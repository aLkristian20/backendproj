# Hotel Room Reservation and Management System

## 1. Project Overview

### 1.1 System Name

**Hotel Room Reservation and Management System (HRRMS)**

### 1.2 Purpose

HRRMS is a backend application for hotel room reservations. It centralizes user accounts, room inventory, reservations, availability checks, and payment records in a MySQL database.

The system provides a REST API for customers to register and manage reservations, staff to maintain rooms and reservations, administrators to manage room types and restricted operations, and API clients to check room availability.

### 1.3 Intended Users

| User | Responsibilities |
|---|---|
| Public guest | Searches room availability and registers a customer account |
| Customer | Logs in, views and manages own reservations, and views own payments |
| Staff | Creates and updates rooms, manages reservations, and records payments |
| Administrator | Performs staff-level operations and manages room types and restricted room deletion |

### 1.4 Current System Boundary

The implemented boundary consists of a NestJS REST API, JWT authentication and role-based authorization, TypeORM, and MySQL.

The system does not currently provide a browser or mobile user interface, a separate identity service, email delivery, reporting, or production database migrations.

## 2. Problem Analysis

Manual or disconnected hotel booking records can cause outdated room availability, overlapping reservations, inconsistent guest records, delayed updates, and unauthorized access.

HRRMS provides a centralized API that validates booking requests, checks overlapping reservations, applies role and ownership rules, and stores records in a relational database.

Before a reservation is created or its dates are changed, the system validates the stay, verifies that the room is active, checks guest capacity, checks for overlapping reservations, and calculates the total from the room type nightly price and stay length.

### 2.1 Scope

Included features are customer registration and login, JWT-protected account lookup, role-based access, room-type and room management, availability search, reservation lifecycle operations, payment records, request validation, and MySQL persistence.

Not included are a web or mobile interface, email confirmations, reports, card processing, separate staff profiles, audit logs, production migrations, and external identity providers.

## 3. Functional Requirements

| ID | Requirement |
|---|---|
| FR-01 | A public guest shall register a customer account with validated details. |
| FR-02 | A registered user shall authenticate using email and password and receive a bearer JWT. |
| FR-03 | An authenticated user shall retrieve current account details. |
| FR-04 | Administrators shall manage room types. |
| FR-05 | Staff and administrators shall create and update rooms. |
| FR-06 | Only administrators shall delete rooms. |
| FR-07 | The system shall prevent room-type deletion while rooms reference it. |
| FR-08 | The system shall prevent room deletion while reservation history exists. |
| FR-09 | Public availability search shall return active rooms with sufficient capacity. |
| FR-10 | The system shall prevent overlapping active reservations for the same room. |
| FR-11 | A customer shall manage only own reservations. |
| FR-12 | Staff and administrators shall view all reservations. |
| FR-13 | Only staff and administrators shall change reservation status. |
| FR-14 | Checked-in or completed reservations shall not be cancelled. |
| FR-15 | Staff and administrators shall record payments. |
| FR-16 | Customers shall view payments only for reservations they own. |

## 4. Nonfunctional Requirements

| Area | Requirement |
|---|---|
| Security | Passwords are hashed; private routes require JWT; roles and record ownership are enforced. |
| Input validation | Request bodies and queries are validated and unknown body fields are rejected. |
| Data integrity | Primary keys, foreign keys, unique values, enum values, and constraints preserve valid records. |
| Availability integrity | Reservation creation and updates use transactions and pessimistic room locking. |
| Rate limiting | Authentication and general API requests are limited. |
| Maintainability | Feature modules separate authentication, users, rooms, reservations, and payments. |
| Privacy | Password hashes and JWT secrets are not returned in API responses. |
| Portability | Database and server settings are supplied through environment variables. |

## 5. System Architecture

```mermaid
flowchart LR
    Client[Guest, Customer, Staff, or Admin Client]
    API[NestJS REST API]
    Guards[JWT and Role Guards]
    Modules[Application Modules]
    TypeORM[TypeORM]
    DB[(MySQL)]

    Client -->|HTTP JSON / Bearer JWT| API
    API --> Guards
    Guards --> Modules
    Modules --> TypeORM
    TypeORM --> DB
```

| Module | Responsibility |
|---|---|
| `auth` | Registration, login, JWT validation, current-user lookup, and roles |
| `users` | User accounts, customer profiles, and safe account responses |
| `room-types` | Room-category CRUD |
| `rooms` | Room CRUD and availability search |
| `reservations` | Booking lifecycle, ownership checks, overlap checks, and totals |
| `payments` | Payment record creation and authorized payment retrieval |
| `config` | Environment variable validation |

## 6. Core System Processes

### 6.1 Registration

1. The guest submits registration details.
2. The API validates the password and required fields.
3. The system checks whether the email exists.
4. The password is hashed using bcrypt with 12 rounds.
5. A `UserAccount` and linked `Customer` profile are created.
6. The public registration process assigns the customer role.

### 6.2 Authentication

The user submits email and password. The API loads the account and password hash, verifies account activity and password, and returns a signed JWT. The JWT payload contains the account ID and role.

### 6.3 Reservation

1. The customer submits room, date, and guest information.
2. The API validates the date range and guest count.
3. The reservation service starts a database transaction.
4. The room is locked and checked for active status.
5. The room type capacity is checked.
6. Existing cancelled reservations are excluded from overlap checks.
7. The room and customer are linked to the reservation.
8. The total is calculated from nightly price and stay length.
9. The reservation is saved with pending status.

### 6.4 Availability Search

The availability query excludes rooms that are inactive, have insufficient capacity, or have a non-cancelled reservation overlapping the requested dates.

The interval behavior follows a half-open date model: a reservation ending on the check-in date does not overlap a stay beginning on that date.

### 6.5 Cancellation

The system changes a reservation to cancelled unless it is already checked in or completed. Cancelled reservations remain in history and are excluded from availability checks.

## 7. Data Analysis

The implementation uses six primary entities.

| Entity | Purpose |
|---|---|
| `UserAccount` | Stores login email, password hash, role, and active status |
| `Customer` | Stores customer name and optional phone |
| `RoomType` | Stores room category, description, price, and capacity |
| `Room` | Stores room number, category, status, and floor |
| `Reservation` | Stores customer, room, stay, guest count, status, and amount |
| `Payment` | Stores reservation payment amount, method, status, reference, and paid time |

### 7.1 Relationships

```mermaid
erDiagram
    USER_ACCOUNT ||--o| CUSTOMER : has
    CUSTOMER ||--o{ RESERVATION : creates
    ROOM_TYPE ||--o{ ROOM : categorizes
    ROOM ||--o{ RESERVATION : receives
    RESERVATION ||--o{ PAYMENT : has
```

- One user account may have one customer profile.
- One customer may have many reservations.
- One room type may have many rooms.
- One room may have many reservations over time.
- One reservation may have many payment records.

### 7.2 Main Enums

| Field | Values |
|---|---|
| Account role | `customer`, `staff`, `admin` |
| Room status | `active`, `maintenance`, `inactive` |
| Reservation status | `pending`, `confirmed`, `checked_in`, `completed`, `cancelled` |
| Payment method | `cash`, `card`, `bank_transfer`, `online`, `other` |
| Payment status | `pending`, `completed`, `failed`, `refunded` |

## 8. API Surface

The application uses the `/api/v1` prefix and exposes 22 documented routes across authentication, room types, rooms, reservations, and payments.

Detailed route names and access rules are maintained in [README.md](README.md), [postman/collections/HRRMS.postman_collection.json](postman/collections/HRRMS.postman_collection.json), and [postman/environments/HRRMS.local.postman_environment.json](postman/environments/HRRMS.local.postman_environment.json).

## 9. Source and Implementation Reference

| Area | Source |
|---|---|
| Application bootstrap | [src/main.ts](src/main.ts) |
| Module and database composition | [src/app.module.ts](src/app.module.ts) |
| Environment validation | [src/config/environment.validation.ts](src/config/environment.validation.ts) |
| Authentication API | [src/auth/auth.controller.ts](src/auth/auth.controller.ts) |
| Authentication rules | [src/auth/auth.service.ts](src/auth/auth.service.ts) |
| Reservation rules | [src/reservations/reservations.service.ts](src/reservations/reservations.service.ts) |
| Room and availability rules | [src/rooms/rooms.service.ts](src/rooms/rooms.service.ts) |
| Package and runtime requirements | [package.json](package.json) |
| Entity directories | [src/users/entities/](src/users/entities/), [src/room-types/entities/](src/room-types/entities/), [src/rooms/entities/](src/rooms/entities/), [src/reservations/entities/](src/reservations/entities/), [src/payments/entities/](src/payments/entities/) |

## 10. Authentication and Security

### 10.1 Authentication Method

HRRMS uses stateless bearer authentication with JSON Web Tokens (JWT). A successful login returns an access token valid for 3600 seconds.

Protected routes require:

```http
Authorization: Bearer <accessToken>
```

The JWT is signed with `JWT_SECRET` from the environment and contains the account ID and role. Configuration is in [src/auth/auth.module.ts](src/auth/auth.module.ts).

### 10.2 Login and Account Protection

The authentication process:

1. checks password length;
2. loads the account and password hash;
3. verifies that the account is active;
4. compares the submitted password using bcrypt;
5. returns a token and safe account information.

Passwords are hashed using bcrypt with 12 rounds during customer registration. Password hashes are excluded from normal queries and are not included in account responses.

### 10.3 Authorization Controls

| Guard | Purpose |
|---|---|
| `JwtAuthGuard` | Requires a valid Bearer token, validates the payload, loads the account, and verifies account state and role |
| `RolesGuard` | Compares route metadata with the authenticated account role |

The role model includes:

- `customer`: manages own reservations and allowed payment records;
- `staff`: manages rooms and reservations and records payments;
- `admin`: manages room types and restricted room deletion.

Reservation ownership is checked in [src/reservations/reservations.service.ts](src/reservations/reservations.service.ts), not only in route guards.

### 10.4 Input and Environment Security

Global request validation removes unknown fields and rejects unknown body properties. Environment validation requires valid ports and a `JWT_SECRET` of at least 32 bytes with no surrounding whitespace.

The application rejects `DB_SYNCHRONIZE=true` in production. Database passwords and JWT secrets must remain outside source control.

### 10.5 Rate Limiting

The application has a global limit of 100 requests per 60 seconds. Registration and login requests have a stricter limit of five requests per 60 seconds.

### 10.6 Security Limitations

The prototype does not include HTTPS or TLS configuration, refresh tokens or revocation, secure HTTP-only browser token storage, account lockout, email verification, password reset, audit logs, payment gateway integration, production secret management, or formal penetration testing.

## 11. Backend Implementation

### 11.1 Technology Stack

| Component | Implementation |
|---|---|
| Runtime | Node.js |
| Language | TypeScript |
| Application framework | NestJS |
| Database access | TypeORM |
| Database | MySQL |
| Authentication | NestJS JWT |
| Password hashing | bcryptjs |
| Validation | class-validator and class-transformer |
| API testing | Postman |

Requirements and package dependencies are declared in [package.json](package.json).

### 11.2 Module Structure

- [src/auth/](src/auth/) contains authentication, guards, and login/registration DTOs;
- [src/users/](src/users/) contains user and customer entities and account operations;
- [src/room-types/](src/room-types/) contains room-type entities and CRUD operations;
- [src/rooms/](src/rooms/) contains rooms and availability operations;
- [src/reservations/](src/reservations/) contains reservation lifecycle and overlap logic;
- [src/payments/](src/payments/) contains payment entities and operations;
- [src/config/](src/config/) validates environment variables.

### 11.3 Database Implementation

TypeORM connects to MySQL using environment configuration and maps six entities. Database synchronization is a development feature; production operation requires migrations and `DB_SYNCHRONIZE=false`.

The exported snapshot is stored at [exports/hotel_reservation.sql](exports/hotel_reservation.sql).

### 11.4 Reservation Data Integrity

Reservation creation and updates use TypeORM transactions. Reservation creation locks the selected room with a pessimistic write lock while checking state, capacity, and overlaps.

Overlap detection excludes cancelled reservations and, when updating, the reservation itself. Existing `checkInDate` must be before the requested `checkOutDate`, and existing `checkOutDate` must be after the requested `checkInDate`.

### 11.5 API Behavior

Common failure types include:

| HTTP status | Meaning |
|---|---|
| `400 Bad Request` | Invalid dates, guest count, or field |
| `401 Unauthorized` | Missing, invalid, or expired bearer token |
| `403 Forbidden` | Valid identity but insufficient role or ownership |
| `404 Not Found` | Referenced record does not exist |
| `409 Conflict` | Duplicate data or unavailable resource |
| `204 No Content` | Successful deletion or cancellation |

## 12. API Testing and Validation

### 12.1 Testing Method

The API was validated with a Postman collection against a local NestJS server and MySQL database:

- [postman/collections/HRRMS.postman_collection.json](postman/collections/HRRMS.postman_collection.json);
- [postman/environments/HRRMS.local.postman_environment.json](postman/environments/HRRMS.local.postman_environment.json).

The collection covers authentication, room types, rooms, availability, reservations, and payments, and stores generated tokens and resource IDs as variables.

### 12.2 Route Coverage

The repository documentation reports 22 API routes and 33 assertions across the test collection.

| Feature group | Main validation areas |
|---|---|
| Authentication | Customer signup, role login, and JWT-protected account lookup |
| Room types | Public retrieval and administrator CRUD |
| Rooms | Public retrieval, availability, staff/admin management, and administrator deletion |
| Reservations | Customer ownership, date updates, cancellation, and privileged access |
| Payments | Staff/admin recording and authorized payment retrieval |

### 12.3 Validation Scenarios

Representative scenarios include customer and privileged login, bearer-token access, room and room-type CRUD, availability search, overlap prevention, reservation updates and cancellation, payment recording and retrieval, and expected `409 Conflict` responses for protected deletions.

### 12.4 Validation Evidence

[README.md](README.md) records that the local collection run passed all 22 requests and 33 assertions. The database snapshot is exported for reproducibility but may contain account or customer data and must be handled as sensitive.

### 12.5 Build Validation

The TypeScript build command is:

```bash
npm run build
```

It compiles the project using [tsconfig.build.json](tsconfig.build.json).

## 13. Conclusion

HRRMS demonstrates a working backend foundation for centralized hotel reservation management. It connects authentication, role-based authorization, room inventory, availability checks, reservation lifecycle operations, and payment records to MySQL through NestJS and TypeORM.

Important integrity features include bcrypt password hashing, JWT bearer authentication, role and ownership enforcement, global DTO validation, overlap detection, transaction locking, and referential protection for rooms and reservations.

The current implementation remains a prototype. Future work should include a user interface, email notifications, reports, staff account management, database migrations, production HTTPS configuration, payment gateway integration, and security testing.

## 14. References

1. NestJS Documentation, <https://docs.nestjs.com/>.
2. NestJS Authentication, <https://docs.nestjs.com/security/authentication>.
3. NestJS Authorization, <https://docs.nestjs.com/security/authorization>.
4. NestJS Configuration, <https://docs.nestjs.com/techniques/configuration>.
5. NestJS Validation, <https://docs.nestjs.com/techniques/validation>.
6. NestJS Rate Limiting, <https://docs.nestjs.com/security/rate-limiting>.
7. TypeORM Documentation, <https://typeorm.io/>.
8. MySQL 8.0 Reference Manual, <https://dev.mysql.com/doc/refman/8.0/en/>.
9. JSON Web Token Documentation, <https://jwt.io/>.
10. bcryptjs Package, <https://www.npmjs.com/package/bcryptjs>.
11. Postman Learning Center, <https://learning.postman.com/>.
12. Microsoft TypeScript Documentation, <https://www.typescriptlang.org/docs/>.
13. Project references:
    - [README.md](README.md);
    - [DESIGN_DOCUMENTATION.md](DESIGN_DOCUMENTATION.md);
    - [package.json](package.json);
    - [src/](src/);
    - [postman/](postman/).
