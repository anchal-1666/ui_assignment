# OnlineTest Pro — Frontend (React + Vite)

Responsive React client for the **Mini Online Test App (MERN)**. Designed with a clean light theme (white/light-gray surfaces, black typography, blue navigation/active highlights, and green submit/success states) that works smoothly on both desktop and mobile devices.

- **Backend Repository:** https://github.com/anchal-1666/backend_assignment

---

## Demo Login Credentials

Seeded via the backend (`npm run seed`):

| Role    | Email                 | Password      |
| ------- | --------------------- | ------------- |
| Student | `student@example.com` | `Student@123` |
| Admin   | `admin@example.com`   | `Admin@123`   |

---

## Features

- **Sign Up & Login:** Email/password authentication with protected student and admin routes.
- **Test Player:** Loads 10 MCQs from the database, shown one question per screen with **Previous / Next** navigation and an **Answered / Unanswered Question Panel**.
- **Persistent 10-Minute Timer:** Synced with backend `expiresAt` and `serverTime` so refreshing or reopening the browser never resets the countdown; auto-submits at `00:00`.
- **Result & Review:** Displays final score, right/wrong/unanswered breakdown, time taken, and correct answers after submission.
- **Attempt History:** Shows past submitted tests with score, date/time, and time taken.
- **Admin Question Bank:** Admins can search, add, edit, and delete MCQs.
- **Mobile Responsive:** Responsive navigation drawer, touch-friendly controls, stacked mobile question navigator, and card-based mobile history view.

---

## Setup Steps (Local Development)

### Prerequisites
- Node.js `>= 18`
- Backend API running locally (`http://localhost:5000`) or deployed on Render

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/anchal-1666/ui_assignment.git
cd ui_assignment
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:

### 3. Start the Frontend
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

### 4. Production Build
```bash
npm run build
```

---
