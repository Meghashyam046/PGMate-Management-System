# PGMate — Smart PG Management System

PGMate is a full-stack Paying Guest (PG) property management system built with React, TypeScript, Tailwind CSS, Express.js, and MongoDB/Mongoose.

## Features

### Owner Portal
- **Dashboard**: Occupancy rate, bed capacity summary, pending tenant allocations, complaint counts, and recent activity.
- **Room Management**: Create, update, filter, and delete rooms with automatic `availableBeds` and status calculation (`Available`, `Partially Occupied`, `Full`, `Maintenance`).
- **Tenant Management**: View registered tenants, approve and allocate tenants to available rooms, transfer rooms, and vacate tenants.
- **Complaint Management**: Filter complaints by status and priority, progress tickets (`Open` → `In Progress` → `Resolved`), or delete entries.
- **Notice Board**: Publish, edit, and remove announcements visible to all residents.

### Tenant Portal
- **Dashboard**: View room allocation status, personal complaint summary, and latest announcements.
- **My Room**: Inspect assigned room number, floor, room type, monthly rent, and check-in date.
- **Complaints**: Submit maintenance complaints with priority levels and track resolution progress.
- **Notice Board & Profile**: Read property notices and update contact details.

## Environment Variables

Configure environment variables in your environment (see `.env.example`):

- `MONGO_URI` *(optional)* — MongoDB Atlas connection string. When omitted in local/preview mode, PGMate uses the built-in server-side persistent JSON store (`.data/pgmate-db.json`).
- `JWT_SECRET` *(optional in dev, recommended in production)* — Secret key used to sign JWT session tokens.
- `APP_URL` *(optional)* — Allowed origin URL for CORS.

## Scripts

- `npm run dev` — Start the Express + Vite development server on port `3000`.
- `npm run build` — Build the React client bundle into `dist/`.
- `npm run start` — Start the production server (`node server.ts`).
- `npm run lint` — Run TypeScript type checking (`tsc --noEmit`).

##. Application Architecture
Present

Includes:
- React 19 + TypeScript + Vite frontend
- Express + Node.js backend
- API routes and middleware
- JWT authentication and role-based access
- MongoDB/Mongoose models
- Request/response flow
- Architecture diagram section

## Setup and Installation
Present

Includes:
- Prerequisites
- Git clone commands
- npm install
- .env configuration
- MongoDB Atlas setup
- Local MongoDB setup

## Instructions to Run
Present

Includes:
- npm run dev
- Local application URL
- API health check
- Type checking
- Production build
- Production start
