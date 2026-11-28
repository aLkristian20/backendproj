# Hotel Room Reservation and Management System

## Design documentation and implementation record

This document develops the **Design Documentation (20%)** portion of the final project. It is based on the student's Laboratory Activities 03 and 04 and the supplied simplified Laboratory Activity 06 text. The final project brief provides the required backend stack and overall requirements.

**Working title:** Hotel Room Reservation and Management System (HRRMS)  
**Project type:** Backend prototype  
**Technology target:** NestJS, TypeORM, MySQL, JWT, and Postman

> **Source and scope note:** The supplied images show work for Activities 03 and 04, and the supplied simplified text covers Activity 06. A separate Activity 05 submission was not provided. The REST API section below records the implemented backend and exceeds the 20-route target; confirm course-specific Activity 05 details against the original handout before submission.

## 1. Project overview

The HRRMS is a web based system for checking room availability and managing hotel reservations. Guests can create an account, view available rooms, and make or manage their reservations. Hotel staff can maintain room information and handle reservations. Administrators can manage room types, accounts, and staff access.

The system addresses the delays and booking conflicts that can happen when room availability and reservations are managed manually. It stores room and reservation information in one database, checks availability before accepting a booking, and can send a reservation confirmation by email.

### Intended users

| User | Main activities |
|---|---|
| Public guest | View available rooms and register for an account |
| Customer | Manage their profile and reservations |
| Hotel staff | View and manage rooms and reservations |
| Administrator | Manage user access, staff roles, and room types |

### Main features

- Customer registration and login
- Room type and room management
- Room availability lookup for a date range
- Reservation creation and status management
- Payment record tracking
- Role based access for customers, staff, and administrators
- Email reservation confirmations (planned; not implemented)
- Reservation and occupancy reporting (planned; not implemented)

## 2. System analysis

### Problem and proposed solution

Manual reservation tracking takes time and can leave room availability out of date. Two staff members may also accept bookings for the same room and overlapping dates. HRRMS centralizes room, customer, reservation, and payment records. Before creating a reservation, the backend checks that the room is active, the guest count fits the room, and no active reservation overlaps the requested dates.

### Functional requirements

1. The system shall allow a customer to register and log in using an email address and password.
2. The system shall show rooms that are suitable and available for the requested dates.
3. The system shall allow an authenticated customer to create, view, update, and cancel their own reservations, subject to hotel policy.
4. The system shall allow staff to manage rooms and reservations.
5. The system shall allow administrators to manage room types and account roles.
6. The system shall record payments against reservations without storing card numbers or security codes.
7. The system shall send a confirmation email after a reservation is confirmed.
8. The system shall provide reservation and occupancy information to authorized staff.

### Nonfunctional requirements

- **Security:** Hash passwords; use HTTPS; protect private routes with JWT; enforce roles and record ownership; validate inputs.
- **Data integrity:** Use primary keys, foreign keys, unique constraints, and date and amount checks.
- **Reliability:** Do not confirm a booking until the room and date range have passed the availability check.
- **Usability:** Use clear error messages and consistent response formats.
- **Maintainability:** Separate controllers, services, entities/repositories, and validation DTOs in the NestJS backend.
- **Privacy:** Keep credentials and payment card data out of API responses and logs.

## 3. System architecture

The implemented prototype uses a three tier design. A browser or API client sends JSON requests to the NestJS application. The application validates requests, applies business rules, and uses TypeORM to access MySQL. Authentication is an internal backend module that issues and validates JWTs; it is not a separate third party service. HTTPS termination, email delivery, and reporting are planned extensions and are not part of the current code.

```mermaid
flowchart LR
    Guest[Guest or Customer]
    Staff[Hotel Staff or Admin]
    Client[Web Browser or Postman Client]
    API[NestJS Application Server]
    Auth[Authentication and Authorization Module]
    Booking[Room and Reservation Modules]
    ORM[TypeORM]
    DB[(MySQL Database)]

    Guest --> Client
    Staff --> Client
    Client -- HTTPS / JSON --> API
    API --> Auth
    API --> Booking
    Auth --> ORM
    Booking --> ORM
    ORM --> DB
    API -- JSON response --> Client
```

### Component responsibilities

| Component | Responsibility |
|---|---|
| Browser or Postman client | Sends requests and displays responses |
| NestJS application server | Exposes REST endpoints and coordinates application modules |
| Authentication module | Verifies credentials, issues JWTs, checks token validity and roles |
| Room and reservation modules | Enforces availability, booking, and management rules |
| TypeORM | Maps application entities to relational tables and runs database queries |
| MySQL database | Stores user accounts, customer profiles, room types, rooms, reservations, and payments |
| Email service | Planned extension; not currently connected to the application |
| Database management tool | Lets authorized administrators inspect and maintain the database; it is not part of the public request path |

### Reservation request flow

1. A customer signs in and receives a JWT.
2. The client sends a reservation request with the JWT in the authorization header.
3. NestJS validates the request body and the JWT, then checks the caller's role and account status.
4. The reservation service checks the date range, room capacity, room status, and overlapping active reservations.
5. TypeORM writes the reservation to MySQL if the checks pass.
6. The application returns the reservation details. The current prototype does not send confirmation email.

## 4. Database design

### Design refinement

The implementation uses a shared `UserAccount` table for email, password hash, role, and account status, with a separate `Customer` profile. Staff and admin are roles on user accounts; separate staff profiles and staff management endpoints are not implemented.

The implementation contains six entities: `UserAccount`, `Customer`, `RoomType`, `Room`, `Reservation`, and `Payment`.

### Entities and relationships

| Entity | Purpose | Primary key | Foreign key |
|---|---|---|---|
| UserAccount | Login identity, role, and account status | UserID | — |
| Customer | Customer profile details | CustomerID | UserID → UserAccount.UserID |
| RoomType | Room category, nightly price, and capacity | RoomTypeID | — |
| Room | Individual room and its operational status | RoomID | RoomTypeID → RoomType.RoomTypeID |
| Reservation | Guest booking for a room and date range | ReservationID | CustomerID → Customer.CustomerID; RoomID → Room.RoomID |
| Payment | Payment record associated with a reservation | PaymentID | ReservationID → Reservation.ReservationID |

```mermaid
erDiagram
    USER_ACCOUNT ||--o| CUSTOMER : has_profile
    CUSTOMER ||--o{ RESERVATION : places
    ROOM_TYPE ||--o{ ROOM : classifies
    ROOM ||--o{ RESERVATION : is_booked_in
    RESERVATION ||--o{ PAYMENT : has

    USER_ACCOUNT {
        int UserID PK
        varchar Email UK
        varchar PasswordHash
        enum Role
        boolean IsActive
        datetime CreatedAt
        datetime UpdatedAt
    }
    CUSTOMER {
        int CustomerID PK
        int UserID FK_UK
        varchar FirstName
        varchar LastName
        varchar Phone
    }
    ROOM_TYPE {
        int RoomTypeID PK
        varchar TypeName UK
        varchar Description
        decimal PricePerNight
        smallint Capacity
    }
    ROOM {
        int RoomID PK
        varchar RoomNumber UK
        int RoomTypeID FK
        enum RoomStatus
        smallint FloorNumber
    }
    RESERVATION {
        int ReservationID PK
        int CustomerID FK
        int RoomID FK
        date CheckInDate
        date CheckOutDate
        smallint NumberOfGuests
        enum BookingStatus
        decimal TotalAmount
        datetime CreatedAt
    }
    PAYMENT {
        int PaymentID PK
        int ReservationID FK
        decimal Amount
        enum PaymentMethod
        enum PaymentStatus
        varchar TransactionReference
        datetime PaidAt
    }
```

One room can appear in many reservations over time. The application must prevent overlapping active reservations for the same room. A room's `RoomStatus` describes whether it can be offered (for example, active or under maintenance); availability for a date range is determined from reservation dates.

### Data dictionary

Types below use MySQL style names. `NOT NULL` is the default unless the constraint column says otherwise. IDs are generated by the database. Field names, lengths, enum values, and nullability describe the current TypeORM entities.

#### UserAccount — login credentials, role, and account status

| Field | Type | Key / constraints | Description |
|---|---|---|---|
| UserID | INT | PK, auto increment | Unique account identifier |
| Email | VARCHAR(254) | UNIQUE | Login email address |
| PasswordHash | VARCHAR(255) | — | Password hash; never a plain-text password |
| Role | ENUM('customer','staff','admin') | — | Authorization role |
| IsActive | BOOLEAN | DEFAULT TRUE | Whether the account may sign in |
| CreatedAt | DATETIME | DEFAULT CURRENT_TIMESTAMP | Account creation time |
| UpdatedAt | DATETIME | DEFAULT CURRENT_TIMESTAMP, updated on change | Most recent account update time |

#### Customer — customer profile information

| Field | Type | Key / constraints | Description |
|---|---|---|---|
| CustomerID | INT | PK, auto increment | Unique customer profile identifier |
| UserID | INT | FK → UserAccount.UserID, UNIQUE | Login account linked to this customer profile |
| FirstName | VARCHAR(80) | — | Customer's first name |
| LastName | VARCHAR(80) | — | Customer's last name |
| Phone | VARCHAR(24) | NULL allowed | Contact phone number |

#### RoomType — room category and standard pricing

| Field | Type | Key / constraints | Description |
|---|---|---|---|
| RoomTypeID | INT | PK, auto increment | Unique room type identifier |
| TypeName | VARCHAR(60) | UNIQUE | Room category name |
| Description | VARCHAR(255) | NULL allowed | Short description of the room category |
| PricePerNight | DECIMAL(10,2) | CHECK PricePerNight >= 0 | Standard nightly price |
| Capacity | SMALLINT UNSIGNED | CHECK Capacity > 0 | Maximum number of guests |

#### Room — individual hotel room

| Field | Type | Key / constraints | Description |
|---|---|---|---|
| RoomID | INT | PK, auto increment | Unique room identifier |
| RoomNumber | VARCHAR(12) | UNIQUE | Hotel room label or number |
| RoomTypeID | INT | FK → RoomType.RoomTypeID | Room category |
| RoomStatus | ENUM('active','maintenance','inactive') | DEFAULT 'active' | Whether the room can be offered for booking |
| FloorNumber | SMALLINT UNSIGNED | — | Floor where the room is located |

#### Reservation — customer booking

| Field | Type | Key / constraints | Description |
|---|---|---|---|
| ReservationID | INT | PK, auto increment | Unique reservation identifier |
| CustomerID | INT | FK → Customer.CustomerID | Customer who made the reservation |
| RoomID | INT | FK → Room.RoomID | Room requested for the stay |
| CheckInDate | DATE | — | First date of the stay |
| CheckOutDate | DATE | CHECK CheckOutDate > CheckInDate | Date the stay ends; must be after check-in |
| NumberOfGuests | SMALLINT UNSIGNED | CHECK NumberOfGuests > 0 | Number of people staying |
| BookingStatus | ENUM('pending','confirmed','checked_in','completed','cancelled') | DEFAULT 'pending' | Current reservation state |
| TotalAmount | DECIMAL(10,2) | CHECK TotalAmount >= 0 | Quoted total for the stay |
| CreatedAt | DATETIME | DEFAULT CURRENT_TIMESTAMP | Time the reservation was created |

The application must also verify that `NumberOfGuests` does not exceed the room type's capacity and that the room has no overlapping active reservation. These checks depend on related rows and belong in the reservation service/transaction logic.

#### Payment — payment record for a reservation

| Field | Type | Key / constraints | Description |
|---|---|---|---|
| PaymentID | INT | PK, auto increment | Unique payment record identifier |
| ReservationID | INT | FK → Reservation.ReservationID | Reservation being paid for |
| Amount | DECIMAL(10,2) | CHECK Amount > 0 | Amount recorded for this payment |
| PaymentMethod | ENUM('cash','card','bank_transfer','e_wallet') | — | Method used to pay |
| PaymentStatus | ENUM('pending','paid','failed','refunded') | DEFAULT 'pending' | Payment state |
| TransactionReference | VARCHAR(100) | UNIQUE, NULL allowed | External or receipt reference, when available |
| PaidAt | DATETIME | NULL allowed | Time payment completed |

### Database design questions

**1. Why is database normalization important?**  
Normalization reduces repeated data and makes updates more reliable. For example, the account email and password hash are stored once in `UserAccount`, rather than duplicated in customer and staff records.

**2. Why should relationships between entities be identified?**  
Relationships show how records connect and let the database enforce valid references. They also support queries such as listing a customer's reservations or payments for one reservation.

**3. Why are primary keys and foreign keys important?**  
Primary keys uniquely identify rows. Foreign keys ensure that a reservation refers to an existing customer and room, and that a payment refers to an existing reservation.

**4. What is a Data Dictionary, and how is it different from an ERD?**  
An ERD shows entities and their relationships. A Data Dictionary defines each field's type, constraints, and meaning so developers can implement the tables consistently.

**5. What problem could happen if a constraint were removed?**  
If `Email` were not unique, two accounts could use the same login email and sign-in could select the wrong account. If `CheckOutDate > CheckInDate` were removed, invalid stays could be stored and availability calculations could fail.

### Database reflection

Proper database design keeps related information organized and limits unnecessary duplication. Primary and foreign keys connect the records while preventing references to records that do not exist. Constraints reject invalid values, such as a negative room price or a checkout date before check-in. Separating accounts from customer and staff profiles avoids repeating login credentials. These choices make room searches and reservation management easier to maintain as the system grows.

## 5. REST API implementation

The NestJS application currently registers 22 routes. The table below matches the controller paths and authorization rules in the code. The collection at `postman/collections/HRRMS.postman_collection.json` contains requests for the authentication, room-type, room, reservation, and payment flows.

### Verification record

The exported Postman collection was run against the local NestJS API and MySQL database with Newman on November 24, 2026. All 22 requests and 33 assertions passed. The run covered signup, login, protected account access, room-type CRUD, room CRUD, room availability, reservation CRUD, and payment record creation and reads. It also verified that deleting a room with reservation history and deleting a room type still referenced by a room return `409 Conflict`. This verifies the current local prototype only; it is not a production deployment test.

All endpoints use the `/api/v1` prefix and JSON. Protected endpoints require `Authorization: Bearer <JWT>`. The API must return only the data allowed for the caller's role and ownership.

| # | Method | Endpoint | Purpose | Access |
|---:|---|---|---|---|
| 1 | POST | `/api/v1/auth/register` | Create a customer account | Public |
| 2 | POST | `/api/v1/auth/login` | Verify credentials and return a JWT | Public |
| 3 | GET | `/api/v1/auth/me` | Return the signed-in user's account/profile | Authenticated |
| 4 | GET | `/api/v1/room-types` | List room types | Public |
| 5 | POST | `/api/v1/room-types` | Create a room type | Admin |
| 6 | GET | `/api/v1/room-types/:roomTypeId` | Get one room type | Public |
| 7 | PATCH | `/api/v1/room-types/:roomTypeId` | Update a room type | Admin |
| 8 | DELETE | `/api/v1/room-types/:roomTypeId` | Deactivate/delete an unused room type | Admin |
| 9 | GET | `/api/v1/rooms` | List rooms with room type | Public |
| 10 | POST | `/api/v1/rooms` | Add a room | Staff or Admin |
| 11 | GET | `/api/v1/rooms/:roomId` | Get one room | Public |
| 12 | PATCH | `/api/v1/rooms/:roomId` | Update room details or status | Staff or Admin |
| 13 | DELETE | `/api/v1/rooms/:roomId` | Delete room only when there is no reservation history | Admin |
| 14 | GET | `/api/v1/rooms/availability?checkInDate=YYYY-MM-DD&checkOutDate=YYYY-MM-DD&guests=2` | Find active rooms that fit guests and have no overlapping non-cancelled reservation | Public |
| 15 | POST | `/api/v1/reservations` | Create a pending reservation; server calculates total | Customer |
| 16 | GET | `/api/v1/reservations` | Customers list own reservations; staff/admin list all | Customer, Staff, Admin |
| 17 | GET | `/api/v1/reservations/:reservationId` | Get a reservation | Owner, Staff, Admin |
| 18 | PATCH | `/api/v1/reservations/:reservationId` | Owner updates dates/guest count; staff/admin may also update status | Owner, Staff, Admin |
| 19 | DELETE | `/api/v1/reservations/:reservationId` | Cancel unless already checked in or completed | Owner, Staff, Admin |
| 20 | POST | `/api/v1/reservations/:reservationId/payments` | Create a payment record | Staff, Admin |
| 21 | GET | `/api/v1/reservations/:reservationId/payments` | List payments for a reservation | Owner, Staff, Admin |
| 22 | GET | `/api/v1/payments/:paymentId` | Get one payment record | Owner, Staff, Admin |

Room deletion is rejected when reservation history exists. Reservation deletion is implemented as a status change to `cancelled`, preserving its history. Room type deletion is rejected when rooms still reference it.

### Example: create a reservation

**Request**

```http
POST /api/v1/reservations
Authorization: Bearer <JWT>
Content-Type: application/json
```

```json
{
  "roomId": 12,
  "checkInDate": "2026-12-10",
  "checkOutDate": "2026-12-12",
  "numberOfGuests": 2
}
```

**Successful response — `201 Created`**

```json
{
  "reservationId": 204,
  "roomId": 12,
  "checkInDate": "2026-12-10",
  "checkOutDate": "2026-12-12",
  "numberOfGuests": 2,
  "bookingStatus": "pending",
  "totalAmount": "5000.00"
}
```

The example amount is illustrative. The application should calculate the amount from the room's stored nightly rate and validated dates; it should not trust a client-supplied total.

### Response and status code conventions

- `200 OK`: successful read or update
- `201 Created`: resource created
- `204 No Content`: successful deletion/deactivation without a response body
- `400 Bad Request`: invalid request data
- `401 Unauthorized`: missing or invalid credentials/token
- `403 Forbidden`: authenticated user lacks the required role or ownership
- `404 Not Found`: resource does not exist or is not visible to the caller
- `409 Conflict`: room unavailable, duplicate email/room number, or conflicting booking
- `500 Internal Server Error`: unexpected server error without exposing secrets

## 6. Authentication and security design

### Login and protected request flow

```mermaid
flowchart TD
    U[User enters email and password] --> L[POST /auth/login]
    L --> C{Credentials valid and account active?}
    C -- No --> E[Return 401 Login Failed]
    C -- Yes --> T[Issue signed JWT]
    T --> R[Return token to client]
    R --> P[Client requests protected endpoint with Bearer token]
    P --> V{Token valid and not expired?}
    V -- No --> U401[Return 401 Unauthorized]
    V -- Yes --> A{Role and ownership allow action?}
    A -- No --> F[Return 403 Forbidden]
    A -- Yes --> S[Run protected operation]
    S --> OK[Return success response]
```

The simplified Activity 06 text provides the authentication flow, roles, and threats. For this database design, a JWT subject should identify the `UserAccount.UserID`; the `role` claim carries `customer`, `staff`, or `admin`. The example token in the supplied text is illustrative only and must not be treated as a real credential.

### Security measures

| Measure | How it protects HRRMS |
|---|---|
| Password hashing | Stores a one-way password hash, never the original password |
| HTTPS | Encrypts credentials, JWTs, and reservation data in transit |
| JWT authentication | Identifies a signed-in account on protected requests |
| Role based access control | Separates customer, staff, and administrator permissions |
| Ownership checks | Prevents a customer from viewing or changing another customer's reservation |
| Input validation | Rejects malformed email, dates, guest counts, and other invalid values |
| Rate limiting | Slows repeated login attempts and password guessing |
| Strong password policy | Encourages passwords that are harder to guess |
| Safe error handling | Avoids returning password hashes, tokens, stack traces, or database secrets |
| Parameterized ORM queries | Reduces the risk of SQL injection from user input |

### Roles and authorization

| Role | Allowed actions |
|---|---|
| Public/Guest | View room types, rooms, and availability; register and log in |
| Customer | View own account; create, view, update dates/guest count, and cancel own reservations; view own payments |
| Staff | Create/update rooms; view and manage reservations; create payment records; view payments |
| Admin | Staff permissions plus create/update/delete room types and delete rooms without reservation history |

Staff/admin accounts are provisioned outside the public API. There are no routes yet for managing account roles, staff profiles, reports, or email.

Authentication answers **who is signing in**. Authorization answers **what that signed-in account may do**. A failed or missing login/token returns `401`; a valid token with insufficient role or ownership returns `403`.

### Common threats and mitigations

| Threat | Example risk | Main mitigation |
|---|---|---|
| SQL injection | Malicious input attempts to read or change database rows | DTO validation and parameterized TypeORM queries |
| Brute force | Repeated password guesses | Rate limiting, generic login errors, and strong password policy |
| Cross-site scripting (XSS) | Injected script runs in a browser | Encode output and validate/clean user supplied text in any client UI |
| Broken access control | Customer reads another guest's reservation | Enforce roles and ownership checks on every protected operation |
| Data breach | Customer or credential data is exposed | Least privilege, password hashing, HTTPS, and limited response fields |
| Token theft | A stolen JWT is used as the account owner | HTTPS, short token lifetime, secure client storage, and careful log handling |

## 7. Conclusion

The HRRMS prototype centralizes account, room, reservation, and payment records in a NestJS and MySQL backend. Its six entities map to relational tables, and its 22 routes cover authentication, room and room-type CRUD, availability, reservations, and payment records. JWT authentication, role checks, and reservation ownership checks protect customer and staff operations. Staff profiles, email notifications, reporting, and production migrations remain future work.

## References

1. *09_Final_Project_Student_Copy.pdf*, supplied final project instructions.
2. *Laboratory_03.md (1).pdf*, supplied Laboratory Activity 03 instructions and student work shown in the images.
3. *Laboratory_04.md.pdf*, supplied Laboratory Activity 04 instructions and student work shown in the images.
4. User supplied simplified text for Laboratory Activity 06, “Authentication and Security Design.”

## Submission notes

- The diagrams in this Markdown file are digital drafts. Laboratory Activities 03 and 04 specify that their submitted architecture diagram and ERD be drawn neatly by hand with a ruler; redraw those diagrams by hand if those lab deliverables are being submitted.
- No separate Activity 05 work was included in the supplied materials. Verify course-specific Activity 05 requirements against the original handout.
- The Postman collection is importable and defines the requested request flows; authorized staff/admin tokens and seeded room records are needed to run privileged CRUD requests.
- Email notifications, occupancy reports, staff profile management, and production migrations are not implemented.
