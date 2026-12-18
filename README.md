# Coworking & Meeting Rooms — Web2 Assignment 2

**Student:** Muratbek Akyl  
**Group:** SE 2523  
**Course:** Web Technologies 2  
**Assignment:** Assignment 2 — Web Application Architecture with Express 5  
**Variant:** 21 — Coworking and Meeting Rooms

## 1. Project Overview

This project is a web application for managing coworking spaces and meeting rooms.

Users can view available rooms, search and filter them, sort results, create new rooms, update existing information, and delete rooms.

The application is built using Express 5 and EJS with the MVC architecture. Room information is stored in a JSON file.

The project also includes the booking cost calculator from Assignment 1.

## 2. Technologies Used

- Node.js
- Express 5
- EJS
- JavaScript (ES Modules)
- HTML and CSS
- JSON file storage
- Node.js Test Runner
- Supertest

## 3. Installation and Running

Clone the repository:

```bash
git clone https://github.com/Akylsolo/Web2_Assignment2.git
cd Web2_Assignment2
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the application:

http://localhost:3000

To start normally:

```bash
npm start
```

To run tests:

```bash
npm test
```

## 4. Main Features

- View all coworking rooms.
- Search rooms by text.
- Filter rooms by room type.
- Sort rooms by different fields.
- Pagination.
- Create new rooms.
- View room details.
- Edit existing rooms.
- Delete rooms.
- Form validation.
- JSON API endpoints.
- Booking cost calculator.
- Centralized error handling.
- Responsive user interface.

## 5. Application Routes

| Method | URL | Description |
|---|---|---|
| GET | `/` | Home page |
| GET | `/about` | About page |
| GET | `/rooms` | List of rooms |
| GET | `/rooms/new` | Create room form |
| POST | `/rooms` | Create a room |
| GET | `/rooms/:id` | Room details |
| GET | `/rooms/:id/edit` | Edit room form |
| POST | `/rooms/:id` | Update a room |
| POST | `/rooms/:id/delete` | Delete a room |
| GET | `/calculator` | Booking calculator |

### Search, Filter and Sort

The rooms page supports:

- `q` — text search.
- `roomType` — filter by room type.
- `sort` — sorting field.
- `order` — ascending or descending order.
- `page` — page number.
- `limit` — number of records per page.

Example:

```text
/rooms?roomType=meeting&sort=hourlyRate&order=asc
```

## 6. JSON API Endpoints

| Method | URL | Description |
|---|---|---|
| GET | `/api/rooms` | Get all rooms |
| GET | `/api/rooms/:id` | Get one room |
| GET | `/api/calculate` | Calculate booking cost |

The API supports searching, filtering, sorting, and pagination.

## 7. Project Architecture

The project follows the MVC architecture with separate application layers:

- **Routes:** Define application URLs and connect middleware with controllers.
- **Controllers:** Handle HTTP requests and responses.
- **Services:** Contain business logic and application rules.
- **Models / Repository:** Handle reading and writing JSON data.
- **Views:** EJS templates used to render HTML pages.
- **Middlewares:** Handle logging, validation, resource loading, 404 errors, and centralized error handling.
- **Lib:** Contains reusable utilities and the original calculator logic.

The `app.js` file configures and exports the Express application, while `server.js` starts the server.

## 8. Business Rule

Each room must have a unique room number (`roomNumber`).

Room numbers are compared without considering uppercase or lowercase letters and surrounding spaces.

For example, `A-101` and `a-101` are considered duplicates.

If a duplicate room number is submitted, the application returns a `409 Conflict` error.

This rule is implemented in the service layer and applies to both creating and updating rooms.

## 9. Validation and Security

The application uses custom validation middleware.

It checks required fields, strings, numbers, integers, dates, and enum values.

Other security and error-handling features include:

- EJS escaped output using `<%= %>`.
- Protection against HTML injection and XSS.
- Custom request logger.
- Resource loading middleware.
- Custom 404 handler.
- Central error handler for HTML and JSON responses.

The XSS test uses the following input:

```html
<script>alert(1)</script>
```

The application displays it as escaped text instead of executing it.

## 10. Testing

The project uses Node.js built-in testing tools and Supertest.

Run all tests:

```bash
npm test
```

The tests cover API endpoints, validation, CRUD operations, error handling, pagination, business rules, and calculator functionality.


## 12. AI Usage

AI tools were used as supporting assistants during the development of this project.

AI helped with:
- Understanding Express 5 and MVC architecture.
- Explaining middleware, routing, and EJS.
- Discussing possible implementation approaches.
- Troubleshooting errors and debugging.
- Reviewing code and understanding assignment requirements.
- Preparing and improving documentation.

AI did not independently develop or complete the entire project. The student participated in the development process, made implementation decisions, adapted the code, tested the application, and reviewed the results.

AI was used as a learning and development assistant, not as a replacement for the student's own work.

## 13. Conclusion

This assignment helped develop practical experience with Express 5, MVC architecture, server-side rendering, REST-style JSON endpoints, middleware, validation, error handling, and file-based data storage.

The project demonstrates how to organize a backend application into separate layers and build a maintainable web application.
