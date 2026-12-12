# DreamSpace — AI-Powered Interior Design Studio

> *Your Room. Your Imagination. A New Reality.*

DreamSpace is an editorial AI-powered interior design platform built with **React + Vite + Tailwind CSS** on the frontend and **FastAPI + SQLAlchemy + PostgreSQL (Supabase)** on the backend.

## Features

- **Editorial Landing Showcase:** Interactive Before/After comparison slider, 8 interior design styles (`Modern`, `Scandinavian`, `Minimalist`, `Japandi`, `Industrial`, `Luxury`, `Bohemian`, `Contemporary`), and filterable Featured Transformations.
- **JWT Authentication & Profile Settings:** Registration, login, bcrypt password hashing, password strength feedback, forgot/reset password flow, and persisted user preferences.
- **AI Design Studio (6-Step Workspace):** Drag-and-drop room upload (JPG/PNG/WEBP, EXIF normalization, Pillow resizing & compression, Cloudinary or local backend storage fallback), customizable finishes, lighting, BDT (`৳`) budget ranges, and honest AI provider status checks.
- **Pluggable AI Generation & Gemini Vision Prompt Enhancement:** Uses Google Gemini (`gemini-4-hydrogen`) for room-aware prompt enhancement and conversational guidance alongside a configurable image-to-image adapter (`Pollinations`).
- **Project History, Favorites & Design Variations:** Search, filter by room/style/favorites, sort by date, view multiple generated variations, rename/delete projects, and review estimated BDT (`৳`) furniture/lighting alternatives.

---

## Local Development

### 1. Backend Setup (`backend/`)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Configure `backend/.env` with your PostgreSQL / Supabase URI, `JWT_SECRET_KEY`, and optional `CLOUDINARY_*`, `AI_PROVIDER`, `AI_API_KEY`, and `GEMINI_API_KEY` values. Then apply migrations and start FastAPI:

```powershell
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup (`frontend/`)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api/*` requests directly to `http://127.0.0.1:8000`.

---

## Testing & Verification

```powershell
# Backend test suite (Auth, Uploads/Optimization, AI Async Jobs, Projects/Favorites/Assistant)
cd backend
.\.venv\Scripts\python.exe -m pytest -v

# Frontend lint & production build
cd frontend
npm run lint
npm run build
```

---

## Production Deployment (Docker Compose)

1. Ensure `backend/.env` contains production `DATABASE_URL` (Supabase Session Pooler `?sslmode=require`), a strong `JWT_SECRET_KEY`, `CORS_ORIGINS`, `CLOUDINARY_*` (recommended for persistent cloud media), and AI keys.
2. Build and launch:
   ```powershell
   docker compose up -d --build
   ```
   - Frontend: `http://localhost:3000` (Nginx SPA + `/api/` reverse proxy)
   - Backend API & Swagger Docs: `http://localhost:8000/docs`
