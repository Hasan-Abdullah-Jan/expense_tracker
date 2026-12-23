# Hisaab: personal expense tracker

Hisaab (حساب, "account") records what you earn and spend, and shows your total income, total expense and balance. Entries can be added, edited, deleted, searched and filtered by category.

**Live app:** https://hisaab-web-ruddy.vercel.app  
**Live API:** https://hisaab-api-beta.vercel.app/api/expenses

| Layer | Technology |
|---|---|
| Frontend | React 19 (Vite) |
| Backend | Node.js + Express 5, a separate REST API |
| Database | Supabase (PostgreSQL) |
| Hosting | Vercel, one project for the API and one for the frontend |

The frontend talks only to the API. Only the API connects to the database.

## Features

- Add, edit and delete entries, with a confirmation before deleting
- Summary cards for total income, total expense and balance
- Filter by category, type or period, search by title, and sort
- Six-month income and expense chart, and spending by category
- Banknote-style balance card whose woven pattern is drawn from your own spending mix
- CSV export, dark theme, and keyboard shortcuts (`N` to add, `/` to search)
- Loading, empty and error states, and a layout that works from 320px up

## Run it locally

You need Node.js 20 or newer and a PostgreSQL connection string. A free [Supabase](https://supabase.com) project works.

**1. Backend**

```bash
cd backend
npm install
cp .env.example .env
```

Open `.env` and set `DATABASE_URL`. Then start the API:

```bash
npm run dev
```

It runs at http://localhost:5000 and creates the `expenses` table by itself. To add sample entries, run `npm run seed`.

**2. Frontend**, in a second terminal

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173.

## Environment variables

| Where | Name | Purpose |
|---|---|---|
| backend | `DATABASE_URL` | PostgreSQL connection string. `POSTGRES_URL`, which Vercel's Supabase integration sets, also works |
| backend | `CORS_ORIGIN` | Frontend addresses allowed to call the API, separated by commas |
| backend | `PORT` | Local port, 5000 by default |
| backend | `DATABASE_CA_CERT` | Optional. The database's CA certificate, to verify its identity as well as encrypt |
| frontend | `VITE_API_URL` | Address of the API, without a trailing slash |

`.env` files are ignored by Git.

## API

| Method | Endpoint | Success | Errors |
|---|---|---|---|
| GET | `/api/expenses` | 200, all entries | 400, 500 |
| GET | `/api/expenses/:id` | 200, one entry | 404, 500 |
| POST | `/api/expenses` | 201, the new entry | 400, 500 |
| PUT | `/api/expenses/:id` | 200, replaces every field | 400, 404, 500 |
| PATCH | `/api/expenses/:id` | 200, changes the fields sent | 400, 404, 500 |
| DELETE | `/api/expenses/:id` | 200 | 404, 500 |
| GET | `/api/health` | 200, database reachable | 500 |

`GET /api/expenses` also accepts `?category=`, `?type=` and `?search=`.

An entry:

```json
{
  "title": "Groceries",
  "amount": 1250.5,
  "category": "Food",
  "date": "2026-01-15",
  "type": "Expense"
}
```

`category` is Food, Travel, Bills or Other. `type` is Income or Expense. An error looks like this:

```json
{
  "message": "Title is required. Amount must be greater than 0",
  "errors": {
    "title": "Title is required",
    "amount": "Amount must be greater than 0"
  }
}
```

## Tests

```bash
cd frontend && npm test
```

The API tests need a PostgreSQL database that can be wiped:

```bash
cd backend && TEST_DATABASE_URL=postgresql://localhost:5432/hisaab_test npm test
```

For Postman, import `postman/Hisaab.postman_collection.json`, set the `baseUrl` variable and run the requests in order. It covers a success and an error case for every endpoint.

## Project structure

```
backend/
  src/
    config/        environment variables and shared constants
    db/            connection pool, table definition, SQL queries
    validators/    request validation
    controllers/   one function per endpoint
    routes/        URL to controller mapping
    middleware/    database check and error handling
    app.js         Express app
    server.js      starts the app
  tests/           API tests
frontend/
  src/
    api/           every call to the backend
    hooks/         data loading and theme
    components/    Header, SummaryCards, ExpenseForm, ExpenseList and others
    utils/         calculations, formatting, validation
postman/           Postman collection
```
