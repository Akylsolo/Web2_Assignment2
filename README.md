# Coworking and Meeting Rooms — Express 5 MVC Web Application

**Course:** Web Technologies 2 (Back End) — WT (B) 1208  
**Assignment:** Assignment 2 (Web Application Architecture with Express)  
**Student:** Muratbek Akyl  
**Group:** SE 2523  
**Variant:** 21 — Coworking and Meeting Rooms  

## Overview

This project migrates the Assignment 1 booking cost calculator into an **Express 5** application organized with the **MVC + Service + Repository** pattern and **EJS** server-side rendering. Users can create, read, update, delete, search, filter, sort, and paginate coworking spaces and meeting rooms (`rooms`), while the A1 booking cost calculator remains available both as an EJS page (`/calculator`) and as a JSON API (`/api/calculate`).

Data is persisted in JSON files (`data/rooms.json` and `data/history.json`) via `fs/promises` with a serialized write queue so concurrent requests cannot corrupt storage.

## Tech Stack

- **Runtime dependencies:** `express` (5.x), `ejs` (no other runtime dependencies)
- **Dev dependencies:** `supertest` (used only for the `node:test` integration test suite)
- **Node.js:** ES Modules (`"type": "module"`), built-in `node:test`, `node:assert`, `node:fs/promises`, `node:crypto`

## Project Structure

```text
Web2_Assignment2/
├── app.js                         # Express 5 app configuration & middleware chain (exported)
├── server.js                      # Imports app.js and calls app.listen(PORT)
├── routes/
│   ├── pages.routes.js            # GET /, GET /about
│   ├── rooms.routes.js            # HTML CRUD routes for /rooms
│   ├── calculator.routes.js       # GET /calculator
│   └── api.routes.js              # Read-only JSON endpoints under /api
├── controllers/
│   ├── rooms.controller.js        # Request/response logic for rooms pages & API
│   └── calculator.controller.js   # Request/response logic for A1 calculator page & API
├── services/
│   ├── rooms.service.js           # Business rules, search/filter/sort/pagination (no req/res/status)
│   └── errors.js                  # Domain errors (ValidationError, NotFoundError, ConflictError)
├── models/
│   └── rooms.repository.js        # JSON persistence with fs/promises and write queue
├── middlewares/
│   ├── logger.js                  # Custom request logger (method, URL, status, ms)
│   ├── validate.js                # Reusable validate(schema) middleware factory
│   ├── load-item.js               # Loads :id into req.item & res.locals.item (404 if missing)
│   ├── not-found.js               # Catch-all 404 handler
│   └── error-handler.js           # Central 4-parameter error handler (HTML & JSON)
├── lib/
│   ├── calculator.js              # A1 booking cost calculator (unchanged)
│   ├── validate.js                # A1 booking input validator (unchanged)
│   ├── storage.js                 # A1 calculation history storage
│   └── room-schema.js             # Shared room validation schema & enums
├── views/
│   ├── partials/
│   │   ├── header.ejs             # Shared layout header & navigation
│   │   └── footer.ejs             # Shared footer (Muratbek Akyl · SE 2523)
│   ├── rooms/
│   │   ├── list.ejs               # Search, filter, sort, pagination & room list
│   │   ├── show.ejs               # Room details, flash banner, delete confirmation
│   │   └── form.ejs               # Shared create/edit form with validation errors
│   ├── home.ejs                   # Domain overview & summary stats
│   ├── about.ejs                  # Student, group, variant, business rule
│   ├── calculator.ejs             # A1 calculator page & recent history
│   └── error.ejs                  # Generic HTML error page (400/404/409/500)
├── public/
│   ├── css/style.css              # Responsive styles (mobile & desktop)
│   └── js/main.js                 # Delete confirmation handler (confirm())
├── data/
│   ├── rooms.json                 # 10 realistic seed room records
│   └── history.json               # Calculator history
├── tests/
│   ├── calculator.test.js         # A1 unit tests (unchanged)
│   ├── validate.test.js           # Tests for validate(schema) middleware factory
│   └── app.test.js                # Supertest tests for API, CRUD, PRG, 409, XSS, pagination
├── .env.example
├── .gitignore
├── AI_USAGE.md
├── package.json
└── README.md
```

### Layer Rules

| Layer | May Use | Must Not Use |
| --- | --- | --- |
| Route (`routes/`) | Router, middleware, controller functions | Business logic, `fs` |
| Controller (`controllers/`) | `req`, `res`, services | `fs`, file paths, SQL |
| Service (`services/`) | Repository, domain rules | `req`, `res`, HTTP status codes |
| Repository (`models/`) | `fs/promises` | `req`, `res`, validation |

## How to Run

```bash
npm install
npm test
npm start
```

For development with automatic reload on file changes:

```bash
npm run dev
```

Or run the entry point directly:

```bash
node server.js
```

> **Note:** The entry point file is `server.js` (not `script.js`). The server runs at `http://localhost:3000` by default (override with `PORT` in `.env` or environment).

## Server-Rendered Pages (EJS)

| Method | Path | Purpose | Success | Errors |
| --- | --- | --- | --- | --- |
| `GET` | `/` | Home: domain overview, stats, featured rooms, links | `200` | — |
| `GET` | `/rooms` | List with `?q=`, `?roomType=`, `?sort=&order=`, `?page=&limit=` | `200` | `400` invalid query |
| `GET` | `/rooms/new` | Empty create form | `200` | — |
| `POST` | `/rooms` | Create room (PRG) | `303` → `/rooms/:id?msg=created` | `400` validation / `409` duplicate |
| `GET` | `/rooms/:id` | Room details page | `200` | `404` |
| `GET` | `/rooms/:id/edit` | Pre-filled edit form | `200` | `404` |
| `POST` | `/rooms/:id` | Update room (PRG) | `303` → `/rooms/:id?msg=updated` | `400`, `404`, `409` |
| `POST` | `/rooms/:id/delete` | Delete room with `confirm()` | `303` → `/rooms?msg=deleted` | `404` |
| `GET` | `/calculator` | A1 booking cost calculator as an EJS view | `200` | `400` invalid query |
| `GET` | `/about` | Name, group, variant, domain, business rule | `200` | — |

## Read-Only JSON Endpoints

| Method | Path | Success | Errors |
| --- | --- | --- | --- |
| `GET` | `/api/rooms` | `200` JSON array (supports `q`, `roomType`, `sort`, `order`, optional `page`/`limit`) | `400` JSON |
| `GET` | `/api/rooms/:id` | `200` JSON room object | `404` JSON `{ "error": "NotFound", "message": "..." }` |
| `GET` | `/api/calculate` | `200` JSON A1 calculator result | `400` JSON |

## Middleware Chain Order (`app.js`)

1. **Parsers & static:** `express.urlencoded({ extended: false })`, `express.json()`, `express.static('public')`
2. **Logger:** `requestLogger` (logs method, URL, status, duration in ms on `res.on('finish')`)
3. **Routes:** `/`, `/rooms`, `/calculator`, `/api`
4. **Not found:** `notFoundHandler` (forwards `NotFoundError` to the error handler)
5. **Error handler:** `errorHandler(err, req, res, next)` (4 parameters; HTML for pages, JSON for `/api/*`, logs stack only on `500`)

## Business Rule (Service Layer)

- **Unique Room Number (`roomNumber`) → `409 Conflict`:**  
  Every coworking space or meeting room must have a unique `roomNumber` (compared case-insensitively after trimming). Creating a room with an existing `roomNumber` or updating a room to collide with another room's `roomNumber` throws a `ConflictError` in `services/rooms.service.js`, which `middlewares/error-handler.js` maps to HTTP `409 Conflict` and renders back on the form with a clear error message and preserved input values (or returns JSON `409` for API requests).

## Security & Validation

- All user data in EJS views is printed strictly with `<%= %>` (HTML-escaped). `<%- %>` is used only for `<%- include(...) %>` partials.
- XSS protection is verified by an automated test creating a room named `<script>alert(1)</script>` and asserting it is rendered escaped as `&lt;script&gt;alert(1)&lt;/script&gt;`.
- `validate(roomSchema)` validates `string`, `number`, `integer`, `date`, `enum`, `required`, `min`, and `max`, collecting all errors at once. The same schema is shared between create and update routes and matches client-side HTML5 form attributes.

## Bonus Features Implemented

- **Pagination** on `GET /rooms` (`?page=&limit=`) with **Previous** and **Next** links preserving current `q`, `roomType`, `sort`, `order`, and `limit` filters.
- **Automated tests** using `node:test` and `supertest` covering the validator factory, JSON API endpoints, HTML pages, PRG redirects, business rule `409`, and XSS escaping.

## Screenshots

To add screenshots for submission, run `npm start` and capture:
- `GET /rooms` with active filters and pagination
- `POST /rooms` form re-rendered with validation errors
- `GET /rooms/:id` details page
- `GET /nonexistent` 404 error page
- `<script>alert(1)</script>` XSS escaping test on room details page
