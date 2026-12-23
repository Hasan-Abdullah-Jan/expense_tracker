# Hisaab: personal expense tracker

Hisaab (حساب, "account") records what you earn and spend, and shows your total income, total expense and balance. Type "chai 450 yesterday" and it becomes an entry.

**Live app:** https://hisaab-web-ruddy.vercel.app  
**Live API:** https://hisaab-api-beta.vercel.app/api/expenses

| Layer | Technology |
|---|---|
| Frontend | React 19 (Vite) |
| Backend | Node.js + Express 5, a separate REST API |
| Database | MongoDB Atlas |
| Hosting | Vercel, one project for the API and one for the frontend |

The frontend talks only to the API. Only the API connects to the database.

## Features

- **Quick add:** write an entry in plain words, such as `petrol 3200 on 4 dec` or `salary +48000`, and check the live preview before saving
- Add, edit and delete entries, with a confirmation before deleting and an Undo after
- Repeat an old entry with today's date, and get title and category suggestions from past entries
- Summary cards for total income, total expense and balance
- Filter by category, type or period, search by title, and sort. The view is kept in the address, so it survives a refresh
- Six-month income and expense chart (pick a month to see only that month), and spending by category
- Banknote-style balance card whose woven pattern is drawn from your own spending mix
- CSV export, dark theme, and keyboard shortcuts (`N` to add, `/` to search)
- Loading, empty and error states, and a layout that works from 320px up

## Run it locally

You need Node.js 20 or newer and a MongoDB connection string. A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster works. In Atlas, open Network Access and allow your address.

**1. Backend**

```bash
cd backend
npm install
cp .env.example .env
```

Open `.env` and set `MONGODB_URI`. Then start the API:

```bash
npm run dev
```

It runs at http://localhost:5000 and creates the `expenses` collection by itself. To add sample entries, run `npm run seed`.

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
| backend | `MONGODB_URI` | MongoDB connection string |
| backend | `MONGODB_PASSWORD` | Optional. Replaces the password in `MONGODB_URI`, so it can be pasted as it is |
| backend | `MONGODB_DB` | Database name, `hisaab` by default |
| backend | `CORS_ORIGIN` | Frontend addresses allowed to call the API, separated by commas |
| backend | `PORT` | Local port, 5000 by default |
| frontend | `VITE_API_URL` | Address of the API, without a trailing slash |

`.env` files are ignored by Git.

## API

| Method | Endpoint | Success | Errors |
|---|---|---|---|
| GET | `/api/expenses` | 200, all entries | 400, 500 |
| GET | `/api/expenses/summary` | 200, total income, expense and balance | 400, 500 |
| GET | `/api/expenses/:id` | 200, one entry | 404, 500 |
| POST | `/api/expenses` | 201, the new entry | 400, 500 |
| PUT | `/api/expenses/:id` | 200, replaces every field | 400, 404, 500 |
| PATCH | `/api/expenses/:id` | 200, changes the fields sent | 400, 404, 500 |
| DELETE | `/api/expenses/:id` | 200 | 404, 500 |
| GET | `/api/health` | 200, database reachable | 500 |

`/api/expenses` and `/api/expenses/summary` accept the filters `?category=`, `?type=`, `?search=`, `?from=` and `?to=` (dates as YYYY-MM-DD). More than 600 requests a minute from one address return 429.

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

The API tests need a MongoDB server. They only touch a database named `hisaab_test`:

```bash
cd backend && TEST_MONGODB_URI=mongodb://localhost:27017 npm test
```

For Postman, import `postman/Hisaab.postman_collection.json`, set the `baseUrl` variable and run the requests in order. It covers a success and an error case for every endpoint.

## Project structure

```
backend/
  src/
    config/        environment variables and shared constants
    db/            connection, collection rules, queries
    validators/    request validation
    controllers/   one function per endpoint
    routes/        URL to controller mapping
    middleware/    rate limiting and error handling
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
