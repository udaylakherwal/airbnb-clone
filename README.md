# Airbnb Web App — Fullstack Marketplace Clone

A production-style full-stack **Airbnb marketplace clone** built with **Next.js (TypeScript)**, **Python FastAPI**, and **SQLite**, replicating Airbnb's photo-forward design system, search & multi-filter discovery, interactive map view, real-time availability calendar, end-to-end booking workflow, wishlists, guest trips, and host CRUD dashboard.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend (`frontend/`)** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Leaflet (`leaflet`) + OpenStreetMap |
| **Backend (`backend/`)** | Python 3.12, FastAPI, SQLAlchemy 2.0, Pydantic v2, PyJWT, bcrypt, `python-multipart` |
| **Database** | SQLite with foreign key enforcement (`PRAGMA foreign_keys=ON`), WAL mode, and composite indexes |
| **Testing** | Pytest + FastAPI `TestClient` (backend integration), Vitest + React Testing Library (frontend unit tests) |

---

## Architecture Overview

```text
AIRBNB CLONE/
├── frontend/                  # Next.js (TypeScript) App Router UI
│   ├── public/images/listings # Curated local property photography (zero broken links)
│   ├── src/
│   │   ├── app/               # Routes: /, /listings/[id], /checkout, /trips, /wishlist, /host, /account
│   │   ├── components/        # Modular UI: Navbar, CategoryBar, ListingCard, FiltersModal, ExploreMap, BookingWidget, ListingForm
│   │   ├── context/           # AuthContext, ToastContext, ThemeContext
│   │   └── lib/               # Typed API client, pricing helpers, utils, constants
│   └── next.config.ts         # Proxies /api/* and /uploads/* to FastAPI backend
│
└── backend/                   # FastAPI Python REST API
    ├── app/
    │   ├── core/              # Settings, SQLite engine & pragmas, JWT/HttpOnly cookie auth, exception handlers
    │   ├── models/            # SQLAlchemy ORM models (User, Listing, ListingImage, Amenity, Booking, Review, Wishlist)
    │   ├── schemas/           # Pydantic v2 request/response DTOs
    │   ├── services/          # Pricing calculator, search/filter engine, atomic overlap validation, rating aggregation
    │   ├── routers/           # /api/auth, /api/users, /api/listings, /api/bookings, /api/reviews, /api/wishlists, /api/host, /api/uploads
    │   ├── seed.py            # Idempotent database seeder (18 global listings, 5 users, bookings, reviews, wishlists)
    │   └── main.py            # App entry point, CORS, static /uploads, auto-init & seed on startup
    └── tests/                 # Pytest integration suite
```

### Same-Origin API Proxy Pattern
`frontend/next.config.ts` rewrites `/api/:path*` and `/uploads/:path*` to `BACKEND_INTERNAL_URL` (default `http://127.0.0.1:8000`). This keeps **HttpOnly JWT session cookies** first-party even when `frontend/` (Vercel) and `backend/` (Render/Railway) are deployed on separate domains, while still supporting standard `Authorization: Bearer` headers and CORS.

---

## SQLite Database Schema

```mermaid
erDiagram
    users ||--o{ listings : hosts
    users ||--o{ bookings : books
    users ||--o{ reviews : writes
    users ||--o{ wishlists : saves
    listings ||--o{ listing_images : has
    listings ||--o{ listing_amenities : offers
    amenities ||--o{ listing_amenities : included_in
    listings ||--o{ bookings : receives
    listings ||--o{ reviews : receives
    listings ||--o{ wishlists : saved_in
```

### Core Tables & Design Decisions
- **`users`**: Stores guests and hosts (`is_host`, `is_superhost`, `is_verified`), bcrypt password hashes, bio, and avatar URL.
- **`listings`**: Indexed on `city`, `country`, `category`, `price_per_night`, `max_guests`, `rating_avg`, and `is_active` with composite filter indexes (`ix_listings_city_country`, `ix_listings_active_category_price`).
- **`listing_images`**: Normalized 1-to-many gallery table ordered by `display_order` so listings support arbitrary image sets with a designated cover photo.
- **`amenities` & `listing_amenities`**: Normalized many-to-many catalog supporting multi-amenity `AND` filtering.
- **`bookings`**: Stores itemized pricing snapshots (`nightly_rate`, `subtotal`, `cleaning_fee`, `service_fee`, `taxes`, `total_price`), `confirmation_code`, guest counts, and status (`pending`, `confirmed`, `cancelled`, `completed`). Indexed via `(listing_id, status, check_in, check_out)` for fast overlap verification (`existing.check_in < check_out AND existing.check_out > check_in`).
- **`reviews`**: Stores overall and 6 sub-category ratings (`cleanliness`, `accuracy`, `communication`, `location`, `checkin`, `value`) and updates `listings.rating_avg` & `review_count` upon submission.
- **`wishlists`**: Unique `(user_id, listing_id)` constraint for persistent favorites.

---

## API Overview

| Group | Endpoints | Description |
| :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/demo-login`, `POST /api/auth/logout`, `GET /api/auth/me` | JWT HttpOnly cookie auth + instant Demo Guest/Host login |
| **Users** | `GET /api/users/me`, `PATCH /api/users/me`, `POST /api/users/become-host` | Profile management and Guest → Host onboarding |
| **Listings** | `GET /api/listings`, `GET /api/listings/amenities`, `GET /api/listings/{id}`, `GET /api/listings/{id}/availability`, `GET /api/listings/{id}/similar` | Search (location, dates, guests), multi-criteria filters, sort, pagination, blocked calendar ranges |
| **Bookings** | `POST /api/bookings/quote`, `POST /api/bookings`, `GET /api/bookings/my-trips`, `PATCH /api/bookings/{id}/cancel` | Live pricing quote, atomic overlap-protected reservation, guest trips & cancellation |
| **Reviews** | `GET /api/reviews/listing/{id}`, `POST /api/reviews/listing/{id}` | Review breakdown & publishing with average recalculation |
| **Wishlists** | `GET /api/wishlists`, `POST /api/wishlists/{id}/toggle` | Save/remove favorite properties |
| **Host CRUD** | `GET /api/host/dashboard`, `GET /api/host/listings`, `POST /api/host/listings`, `PATCH /api/host/listings/{id}`, `DELETE /api/host/listings/{id}`, `GET /api/host/bookings`, `PATCH /api/host/bookings/{id}/status` | Ownership-enforced property CRUD & incoming reservation management |
| **Uploads** | `POST /api/uploads` | Local image upload (`JPG`, `PNG`, `WEBP` up to 5 MB) |

Interactive Swagger documentation is available at `http://127.0.0.1:8000/docs` when the backend is running.

---

## Local Setup & Running

### Prerequisites
- **Node.js** 18+ (tested with v26)
- **Python** 3.10+ (tested with 3.12)

### 1. Start the Backend (`backend/`)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

On first startup, the backend automatically creates the SQLite schema in `backend/data/airbnb.db` and seeds **18 global listings**, **5 sample users** (3 hosts, 2 guests), active/past/cancelled **bookings**, **reviews**, and **wishlists**.

### 2. Start the Frontend (`frontend/`)

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Demo Accounts (Seeded Development Credentials)

You can log in via the UI using **Instant Demo Guest** / **Instant Demo Host** buttons or with email & password:

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Demo Guest** | Alex Rivera | `guest@airbnb.demo` | `password123` |
| **Demo Host (Superhost)** | Maya Lin | `host@airbnb.demo` | `password123` |
| **Additional Host** | Liam O'Connor | `liam@airbnb.demo` | `password123` |
| **Additional Host** | Elena Rossi | `elena@airbnb.demo` | `password123` |

---

## Running Tests & Quality Checks

### Backend Integration Tests (`pytest`)
```bash
backend/.venv/bin/pytest -c backend/pytest.ini backend/tests -v
```

### Frontend Checks (`typecheck`, `lint`, `vitest`, `build`, `playwright e2e`)
```bash
npm --prefix frontend run typecheck
npm --prefix frontend run lint
npm --prefix frontend test
npm --prefix frontend run build
# With backend (port 8000) and frontend (port 3000) running:
npm --prefix frontend run test:e2e
```

---

## Mocked / Placeholder Sections (Per Assignment Scope)

- **Payment Checkout**: Mocked "Confirm and pay" workflow (Visa/Mastercard demo selector) that executes real booking validation and persists reservations in SQLite without charging real cards.
- **Guest–Host Messaging**: Clean "Coming Soon" modal on the listing detail page; guests can attach arrival notes during checkout.
- **Identity Verification**: Displayed as a verified demo badge + "Coming Soon" integration panel on the Account page.

---

## Deployment Guide

### Backend (Render / Railway)
- Root Directory: `backend`
- Build Command: `pip install -r requirements.txt`
- Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Environment Variables:
  - `PYTHON_VERSION=3.12.5` (matches `.python-version` so prebuilt wheels like `pydantic-core` install cleanly instead of compiling from source on Python 3.14)
  - `ENV=production`
  - `SECRET_KEY=<strong-random-32+-char-secret>`
  - `CORS_ORIGINS=https://your-frontend.vercel.app`
  - `COOKIE_SECURE=true` (when served over HTTPS)
  - Note: FastAPI automatically creates and seeds SQLite on cold boot if empty; mount a persistent disk at `/opt/render/project/src/backend/data` if you want user-created listings/bookings to persist across container restarts on Render.

### Frontend (Vercel)
- Root Directory: `frontend`
- Build Command: `npm run build`
- Environment Variable:
  - `BACKEND_INTERNAL_URL=https://your-backend.onrender.com`
