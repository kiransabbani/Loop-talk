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
