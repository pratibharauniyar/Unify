# Unify

**Unify** is a beginner-friendly MERN stack + GraphQL web application serving as a central college updates, club activity, and event pass booking portal.

## Tech Stack

- **Backend:** Node.js, Express.js (`express`), Mongoose (`mongoose`), GraphQL (`graphql`, `express-graphql`), `dotenv`
- **Database:** MongoDB
- **Frontend:** Vanilla HTML5, CSS3, and JavaScript (`fetch()`)
- **Standalone Status Service:** Built-in Node.js `http` module (`statusServer.js`)

---

## Project Structure

```text
unify-app/
├── config/
│   └── db.js                 # MongoDB connection helper
├── controllers/
│   ├── noticeController.js   # REST handlers for notices & club events
│   └── studentController.js  # REST handlers for student directory
├── graphql/
│   └── schema.js             # GraphQL types, queries, and mutations
├── models/
│   ├── Notice.js             # Mongoose Notice/Event schema
│   ├── Student.js            # Mongoose Student schema
│   └── Booking.js            # Mongoose Event Pass Booking schema
├── public/
│   ├── index.html            # Frontend SPA shell & modals
│   ├── style.css             # Responsive styling
│   └── app.js                # Frontend fetch() logic for REST & GraphQL
├── routes/
│   ├── noticeRoutes.js       # /api/notices routes
│   └── studentRoutes.js      # /api/students routes
├── .env.example              # Environment variable template
├── .gitignore
├── package.json
├── server.js                 # Main Express + GraphQL + static UI server
└── statusServer.js           # Standalone Node.js HTTP status server
```

---

## Setup Instructions

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v18+ recommended)
- [MongoDB](https://www.mongodb.com/) running locally (or a MongoDB Atlas connection string)

### 2. Install Dependencies
```bash
cd unify-app
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` and update values if needed:
```bash
cp .env.example .env
```

`.env` variables:
```env
PORT=3000
STATUS_PORT=3001
MONGO_URI=mongodb://127.0.0.1:27017/unify
```

### 4. Run the Main Server (`server.js`)
Start in production mode:
```bash
npm start
```
Or start in development mode with auto-reload (`nodemon`):
```bash
npm run dev
```
- Frontend UI: `http://localhost:3000`
- GraphiQL IDE: `http://localhost:3000/graphql`

### 5. Run the Standalone Status Server (`statusServer.js`)
In a separate terminal:
```bash
node statusServer.js
```
- Status Server: `http://localhost:3001`

---

## API Reference

### Notices & Club Activities REST API (`/api/notices`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/notices` | Fetch all notices/events |
| `GET` | `/api/notices/:id` | Fetch a single notice by ObjectId (`400` invalid ID, `404` missing) |
| `GET` | `/api/notices/category/:category` | Filter notices by category (`404` if none found) |
| `POST` | `/api/notices` | Create a new notice (`201`) |
| `PUT` | `/api/notices/:id` | Update an existing notice using `$set` |
| `DELETE` | `/api/notices/:id` | Delete a notice |

### Student Directory REST API (`/api/students`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/students` | Register a student (`201` Created; `400` on duplicate email or validation error) |
| `GET` | `/api/students` | Fetch all students (supports optional `?minAge=20` query) |
| `GET` | `/api/students/:id` | Fetch a student by ObjectId (`400` invalid ID, `404` missing) |
| `PUT` | `/api/students/:id` | Update student details using `$set` |
| `DELETE` | `/api/students/:id` | Delete a student |

---

## GraphQL API (`/graphql`)

Open `http://localhost:3000/graphql` to explore interactively in GraphiQL.

### Queries
- `searchEvents(category: String, clubName: String)` — Filter events and check live `availableSeats`.
- `bookingByPassId(passId: String!)` — Retrieve a booking along with nested `notice` and `student` objects.

### Mutations
- `bookPass(input: BookPassInput!)` — Takes `{ noticeId, studentId, passType }` (`GENERAL`, `VOLUNTEER`, or `VIP`), validates `availableSeats > 0` (returns a GraphQL error if sold out), decrements `availableSeats`, and generates a unique `passId`.
- `cancelPass(passId: String!)` — Marks a booking `CANCELLED` and restores `availableSeats` on the event.

#### Example GraphQL Mutation
```graphql
mutation {
  bookPass(input: {
    noticeId: "REPLACE_WITH_NOTICE_ID"
    studentId: "REPLACE_WITH_STUDENT_ID"
    passType: VIP
  }) {
    passId
    passType
    status
    notice {
      title
      availableSeats
    }
    student {
      name
      email
    }
  }
}
```

---

## Standalone HTTP Status Server (`statusServer.js`, Port `3001`)

| Method | Route | Response |
| :--- | :--- | :--- |
| `GET` | `/` | `200` Plain text operational greeting |
| `GET` | `/about` | `200` HTML "About Unify" page with `Content-Type` and `Cache-Control` headers |
| `GET` | `/info` | `200` JSON server and request metadata |
| `ANY` | `/*` | `404` JSON Not Found error message |
