# Centry Pass Frontend

This directory contains the Centry Pass React frontend. For full-stack setup, database migrations, API configuration, routes, LAN setup, and troubleshooting, see the [project README](../README.md).

## Requirements

- Node.js 20 or newer
- npm
- The Centry Pass PHP API running on port `8000`

## Run locally

```powershell
npm install
npm run dev -- --host 0.0.0.0 --port 5173
```

Open `http://localhost:5173`.

## Build and type check

```powershell
npm run typecheck
npm run build
```

## LAN QR setup

Create `.env.local` in this directory:

```env
VITE_PUBLIC_APP_URL=http://<computer-ip>:5173
```

Replace `<computer-ip>` with the computer's LAN IPv4 address and restart Vite. The frontend uses the browser/phone host with port `8000` for API requests.
