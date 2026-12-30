# Loop Talk

Loop Talk is a real-time chat application with a React frontend and an Express, MongoDB, and Socket.IO backend.

## Features

- User registration and login
- Direct and group conversations
- Real-time messaging, online status, and typing indicators
- Message delivery and read status
- File attachments (up to 10 MB per upload)

## Tech stack

- Frontend: React, Vite, Tailwind CSS, Socket.IO client
- Backend: Node.js, Express, MongoDB with Mongoose, Socket.IO

## Prerequisites

- Node.js and npm
- MongoDB, running locally or available through a connection URI

## Run locally

1. Clone the repository and open its directory:

   ```powershell
   git clone https://github.com/kiransabbani/Loop-talk.git
   Set-Location Loop-talk
   ```

2. Create the backend environment file:

   ```powershell
   Copy-Item backend/.env.example backend/.env
   ```

   Edit `backend/.env` and set `MONGODB_URI` and a long, random `JWT_SECRET`.

3. In one terminal, install dependencies and start the backend:

   ```powershell
   Set-Location backend
   npm install
   npm run dev
   ```

4. In a second terminal from the repository directory, install dependencies and start the frontend:

   ```powershell
   Set-Location frontend
   npm install
   npm run dev
   ```

5. Open [http://localhost:5173](http://localhost:5173). The Vite development server proxies API and Socket.IO requests to the backend on port 5000.

## Configuration

The backend reads these variables from `backend/.env`:

| Variable | Purpose | Example/default |
| --- | --- | --- |
| `PORT` | Backend HTTP port | `5000` |
| `MONGODB_URI` | MongoDB connection URI | `mongodb://127.0.0.1:27017/loop-talk` |
| `JWT_SECRET` | Secret used to sign authentication tokens | Set your own long, random value |
| `CLIENT_URL` | Allowed frontend origin(s), comma-separated | `http://localhost:5173` |
| `NODE_ENV` | Runtime environment | `development` |

The health endpoint is available at `http://localhost:5000/api/health`.

The frontend optionally reads these variables at build time:

| Variable | Purpose | Example/default |
| --- | --- | --- |
| `VITE_API_URL` | Backend API base URL, including `/api` | `/api` locally; the deployed Loop Talk backend in production |
| `VITE_SOCKET_URL` | Backend origin for Socket.IO | API origin |

For the current Render deployment, the frontend uses `https://loop-talk-1.onrender.com/api` for API requests and the same backend origin for Socket.IO by default. In the frontend Render service's environment settings, set `VITE_API_URL` to `https://loop-talk-1.onrender.com/api` and `VITE_SOCKET_URL` to `https://loop-talk-1.onrender.com` if you prefer explicit configuration, then trigger a new frontend deploy because Vite reads these values at build time. Set the backend Render service's `CLIENT_URL` to `https://loop-talk-mbdo.onrender.com`.

On Render, the backend trusts one proxy hop so Express rate limiting can use Render's forwarded client IP without trusting arbitrary forwarded headers.

After deploying, verify `https://loop-talk-1.onrender.com/api/health` returns `{"status":"ok","database":"connected"}`. If it returns an error or stays unavailable, check the backend Render service's deploy/runtime logs and its `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL` settings.

Production session cookies use `SameSite=None; Secure; Partitioned` so browsers that block ordinary third-party cookies can keep the session between the separate Render services. API requests and Socket.IO handshakes with an `Origin` header are restricted to the backend's configured `CLIENT_URL`. If a browser does not support partitioned cookies, use frontend and backend custom domains on the same site.
