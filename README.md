# Daybook — Daily Focus

A responsive, single-page daily task manager built with plain HTML, CSS, and JavaScript. Built as part of a full-stack development internship project to practice responsive UI design and front-end fundamentals without any frameworks.

## Description

Daybook helps you plan and track daily tasks with a clean, distraction-free interface. It blends three color themes — **Mocha Mousse**, **Ethereal Blue**, and **Moonlit Grey** — into one cohesive palette, where each theme also carries functional meaning (e.g. task categories are color-coded by theme).

### Features
- Add, edit, complete, and delete tasks
- Categorize tasks as Work, Personal, Study, or Errand (color-coded)
- Set priority levels (Low / Medium / High)
- Add optional due dates, with automatic overdue highlighting
- Search/filter tasks in real time
- Filter by All / Active / Completed / High priority
- Clear all completed tasks in one click
- Circular progress ring showing completion percentage
- Light and dark ("Moonlit") mode toggle
- Fully responsive layout — works on mobile, tablet, and desktop
- Data persists locally using `localStorage` — no backend or database required

### Built With
- HTML5
- CSS3 (custom properties, Flexbox, responsive design)
- Vanilla JavaScript (no frameworks or libraries)
- [Google Fonts](https://fonts.google.com/) — Fraunces, Inter, IBM Plex Mono

## How to Run

No installation, build steps, or dependencies are required — it's a single self-contained HTML file.

1. Download or clone this repository.
2. Open the file `daybook.html` directly in any modern web browser (Chrome, Firefox, Edge, Safari) by double-clicking it, or right-click → Open with → your browser.

That's it — the app runs entirely client-side.

### Optional: run with a local server
Some browsers restrict certain features (like fonts or storage) when opening files directly via `file://`. If you run into issues, serve it locally instead:

```bash
# Using Python 3
python -m http.server 8000

# Then open in your browser:
# http://localhost:8000/daybook.html
```

## Project Structure
```
daybook/
├── daybook.html   # Front-end application (HTML + CSS + JS)
├── server.js      # Backend REST API (Express.js) — routes & validation
├── db.js          # Database layer (SQLite) — schema & CRUD queries
├── package.json   # Backend dependencies
├── .gitignore     # Excludes node_modules/ and the local database file
└── README.md      # Project documentation
```

## Backend API

A simple Node.js + Express REST API that handles task data, validation, and responses, backed by a real **SQLite database** for persistent storage.

### Setup
```bash
npm install
npm start
```
The API runs at `http://localhost:3000`. A `daybook.db` SQLite file is created automatically in the project folder on first run, seeded with one example task.

> **Requirement:** Node.js **22.5 or later**. The database layer uses Node's built-in `node:sqlite` module, so no separate database server or driver install is needed. Check your version with `node -v`; update from [nodejs.org](https://nodejs.org) if needed.

### Database schema

One table, `tasks`:

| Column       | Type    | Notes                                                  |
|--------------|---------|---------------------------------------------------------|
| `id`         | INTEGER | Primary key, auto-incremented                           |
| `text`       | TEXT    | Required, non-empty                                      |
| `category`   | TEXT    | One of `work`, `personal`, `study`, `errand`             |
| `priority`   | TEXT    | One of `low`, `medium`, `high`                           |
| `due_date`   | TEXT    | Optional (`YYYY-MM-DD`)                                   |
| `done`       | INTEGER | `0` or `1` (boolean)                                     |
| `created_at` | TEXT    | Set automatically on insert                              |

```sql
CREATE TABLE IF NOT EXISTS tasks (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  text        TEXT NOT NULL,
  category    TEXT NOT NULL CHECK (category IN ('work','personal','study','errand')),
  priority    TEXT NOT NULL CHECK (priority IN ('low','medium','high')),
  due_date    TEXT,
  done        INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0,1)),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
```

`CHECK` constraints act as a safety net at the database level, while the API layer validates input first so users get clear error messages rather than raw SQL errors. All queries use parameterized `?` placeholders (never string-concatenated SQL), which protects against SQL injection.

### Endpoints

| Method | Endpoint            | Description                                  |
|--------|----------------------|-----------------------------------------------|
| GET    | `/api/health`         | Health check                                  |
| GET    | `/api/tasks`           | List all tasks (supports query filters below) |
| GET    | `/api/tasks/:id`       | Get a single task by id                       |
| POST   | `/api/tasks`           | Create a new task                             |
| PUT    | `/api/tasks/:id`       | Update an existing task                       |
| DELETE | `/api/tasks/:id`       | Delete a task                                 |
| GET    | `/api/stats`           | Get open / done / total counts                |

**Query filters for `GET /api/tasks`:** `?filter=active|done`, `?category=work|personal|study|errand`, `?priority=low|medium|high`, `?search=text`

### Example: create a task
```bash
curl -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"text":"Write API docs","category":"study","priority":"high","dueDate":"2026-08-01"}'
```

Response:
```json
{
  "id": 2,
  "text": "Write API docs",
  "category": "study",
  "priority": "high",
  "dueDate": "2026-08-01",
  "done": false,
  "createdAt": "2026-07-25 04:56:00"
}
```

### Validation rules
- `text` — required, non-empty string, max 140 characters
- `category` — must be one of `work`, `personal`, `study`, `errand` (defaults to `personal`)
- `priority` — must be one of `low`, `medium`, `high` (defaults to `medium`)
- `dueDate` — optional, must be a valid date if provided
- `done` — optional boolean (defaults to `false`)
- `id` (in the URL) — must be a positive integer

Invalid requests return `400` with an `errors` array. Missing tasks return `404`. Unexpected database failures return `500`.

## Author
Created as part of a full-stack development internship project.

## License
This project is open source and available for personal or educational use.