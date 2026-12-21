# AI Usage Declaration

- **Tools used:** Antigravity AI coding assistant
- **Parts assisted:**
  - Restructuring the Assignment 1 project into Express 5 MVC + Service + Repository layers (`app.js`, `server.js`, `routes/`, `controllers/`, `services/`, `models/`).
  - Writing custom middleware (`middlewares/logger.js`, `middlewares/validate.js`, `middlewares/load-item.js`, `middlewares/not-found.js`, `middlewares/error-handler.js`).
  - Creating the shared room schema (`lib/room-schema.js`), seed dataset (`data/rooms.json`), EJS templates (`views/`), responsive CSS (`public/css/style.css`), and delete confirmation script (`public/js/main.js`).
  - Adding `node:test` and `supertest` tests (`tests/validate.test.js`, `tests/app.test.js`) and drafting `README.md`.
- **What was kept unchanged from Assignment 1:**
  - `lib/calculator.js`, `lib/validate.js`, `lib/storage.js`, and `tests/calculator.test.js`.
- **Verification:**
  - Verified all A1 unit tests, schema validator tests, and Supertest integration tests pass with `npm test`.
  - Verified strict author details (`Muratbek Akyl`, `SE 2523`) in the footer, `/about`, `data/rooms.json`, and `README.md`.
