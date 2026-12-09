# OnlineTest Pro — Frontend (React + Vite)

Responsive React client for the **Mini Online Test App (MERN)**.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env` from `.env.example`:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

3. Start the Vite dev server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173`.

## Production Build

```bash
npm run build
```

## Demo Login Credentials (Seeded via Backend)

| Role    | Email                 | Password      |
| ------- | --------------------- | ------------- |
| Student | `student@example.com` | `Student@123` |
| Admin   | `admin@example.com`   | `Admin@123`   |

## Deploying to Vercel or Netlify

1. Set environment variable `VITE_API_URL` to your deployed backend API URL (e.g. `https://your-backend.onrender.com/api`).
2. Build command: `npm run build` | Output directory: `dist`.
3. SPA routing rewrites are pre-configured via `vercel.json` (Vercel) and `public/_redirects` (Netlify).
