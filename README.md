# StayEase — Full-Stack PG Management System

Single-owner, multi-building Paying Guest (PG) accommodation management system built with **React + Vite + Tailwind CSS**, **Python FastAPI**, and **MongoDB** (`stayease_db`).

## Prerequisites
- Python 3.11+
- Node.js 20+ and npm
- MongoDB Server running locally on `mongodb://localhost:27017` (or configured via `MONGODB_URI`)

## Environment Setup
1. Copy `backend/.env.example` to `backend/.env` and update secrets (`JWT_SECRET_KEY`, `JWT_REFRESH_SECRET_KEY`, `OWNER_PASSWORD`, Razorpay keys if needed).
2. Copy `frontend/.env.example` to `frontend/.env`.

## Seed Data
```powershell
cd backend
.\.venv\Scripts\python.exe -m app.scripts.seed_owner
# Optional full demo dataset (2 buildings, 2 managers, 10 students, rooms, invoices, payments, expenses, complaints, menus):
.\.venv\Scripts\python.exe -m app.scripts.seed_demo
```

### Demo Credentials (`seed_demo`)
- **Owner:** `owner@stayease.com` / `ChangeMe@123`
- **Manager 1 (Lavender Residency):** `manager1@stayease.com` / `Manager@123`
- **Manager 2 (Orchid Heights):** `manager2@stayease.com` / `Manager@123`
- **Students:** `student1@stayease.com` .. `student10@stayease.com` / `Student@123`

## Run Backend (FastAPI)
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

## Run Frontend (React + Vite)
```powershell
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173` and proxies `/api` requests to `http://localhost:8000`.
