
# SysPulse - Device Telemetry Monitoring Platform

SysPulse is a React-based device monitoring dashboard.

## Features

- User login and registration
- User dashboard
- Admin dashboard
- Device monitoring
- Telemetry charts
- Add device interface
- Admin view of registered users and devices

## Technologies Used

- React
- JavaScript
- Vite
- Tailwind CSS
- Lucide React

## Installation

First, install Node.js.

Open the project folder in VS Code and open the terminal.

Run:

```bash
npm install
```

## Run the Project

Run:

```bash
npm run dev
```

Open the local URL displayed in the terminal.

## Build the Project

Run:

```bash
npm run build
```

## Note

The frontend talks to the Express backend in `../Backend` (Supabase for auth, users and devices; InfluxDB for telemetry).
Copy `.env.example` to `.env` and set `VITE_API_URL` to the backend URL.
