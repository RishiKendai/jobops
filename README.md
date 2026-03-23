# Job Hunt Dashboard (Vanilla JS + Neon Postgres)

A modern blue/black themed dashboard to track:
- company
- package range
- referral contact
- messaged status + messaged date
- combined response/referral status
- applied status + applied date

## 1) Setup Neon + Env

Install dependencies:

```bash
npm install
```

Create your env file:

```bash
cp .env.example .env
```

Then set:

- `DATABASE_URL` to your Neon connection string
- `PORT` (optional, default is `5500`)

The server auto-creates `job_tracker_entries` table at startup if it does not exist.

## 2) Run Locally

From this folder:

```bash
npm start
```

Then open:

`http://localhost:5500`

## 3) Project Files

- `index.html` - dashboard layout (metrics, filters, table, modal)
- `styles.css` - cool-tone blue + black modern styling
- `app.js` - UI + filtering + rendering logic
- `db.js` - browser API client for DB operations
- `server.js` - HTTP server + route handlers
- `db/postgres/client.js` - Neon client initialization
- `db/postgres/schema.js` - table/index bootstrap
- `db/postgres/jobTrackerRepo.js` - all job tracker Postgres queries
- `.env.example` - env template for `DATABASE_URL` and `PORT`
- `query.txt` - SQL to create table + import existing JSON records
