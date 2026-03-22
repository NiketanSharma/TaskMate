# TaskMate - Node + React (JSON storage, JWT auth)

## Structure
- backend: Express server using db.json for persistence (JWT auth)
- frontend: React app (Tailwind via CDN)

## Quick start

1. Start backend:
   cd backend
   npm install
   npm start

2. Start frontend:
   cd frontend
   npm install
   npm start

Frontend expects backend at http://localhost:5000 (you can change REACT_APP_API_URL env var)

NOTE: Tailwind is included via CDN in public/index.html for simplicity.
