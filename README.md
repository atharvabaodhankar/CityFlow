# 📍 SpotSense — Nearby Places Finder

Discover nearby **Cafes, Hospitals, Gyms, ATMs & Restaurants** on an interactive map — powered by Google Maps, Google Places API, and Upstash Redis caching.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Redis](https://img.shields.io/badge/Upstash_Redis-Cache-DC382D?logo=redis&logoColor=white)

---

## ✨ Features

- 🗺️ **Interactive Google Map** — centers on your live location
- 📂 **Category Filters** — Cafes ☕ | Hospitals 🏥 | Gyms 💪 | ATMs 🏧 | Restaurants 🍽️
- 📍 **Custom Markers** — category-colored pins on the map
- 📋 **Place Detail Cards** — name, star rating, open/closed status, distance, address
- ⚡ **Redis Caching** — 24hr TTL, reduces API costs & speeds up repeat searches
- 🔒 **Secure** — Google Places API key stays on the backend, never exposed to the client
- 🌙 **Dark Glassmorphism UI** — premium look with smooth animations

---

## 🏗️ Architecture

```
┌──────────────────┐       ┌────────────────────┐       ┌──────────────────┐
│   React + Vite   │──────▸│   Express Backend   │──────▸│  Google Places   │
│   (port 5173)    │  GET  │   (port 3001)       │  POST │  API (New)       │
│                  │       │                     │       └──────────────────┘
│  Google Maps JS  │       │   Upstash Redis     │
│  API (map)       │       │   (24hr cache)      │
└──────────────────┘       └────────────────────┘
```

**Flow:** Browser geolocation → Map renders → User clicks category → Frontend calls `/api/nearby` → Backend checks Redis → Cache miss? → Calls Google Places API → Caches result → Returns places → Pins appear on map → Click pin → Detail card

---

## 🚀 Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) v18+
- A [Google Cloud](https://console.cloud.google.com) project with:
  - **Maps JavaScript API** enabled
  - **Places API (New)** enabled
  - Billing enabled ($200/mo free credit)
  - An API key
  - A [Map ID](https://console.cloud.google.com/google/maps-apis/studio/maps) (type: JavaScript)
- An [Upstash Redis](https://upstash.com) database (free tier)

### 1. Clone & install

```bash
git clone https://github.com/atharvabaodhankar/SpotSense.git
cd SpotSense

# Install backend
cd backend
npm install

# Install frontend
cd ../frontend
npm install
```

### 2. Configure environment variables

**Backend** — create `backend/.env`:
```env
PLACES_API_KEY=your_google_places_api_key
UPSTASH_REDIS_REST_URL=your_upstash_redis_rest_url
UPSTASH_REDIS_REST_TOKEN=your_upstash_redis_rest_token
PORT=3001
```

**Frontend** — create `frontend/.env`:
```env
VITE_GOOGLE_MAPS_KEY=your_google_maps_javascript_api_key
```

### 3. Run

```bash
# Terminal 1 — Backend
cd backend
npm run dev        # → http://localhost:3001

# Terminal 2 — Frontend
cd frontend
npm run dev        # → http://localhost:5173
```

Open **http://localhost:5173** → allow location → pick a category → explore! 🗺️

---

## 📁 Project Structure

```
SpotSense/
├── backend/
│   ├── server.js              # Express app, CORS, health check
│   ├── routes/
│   │   └── nearby.js          # /api/nearby — validation, cache, Places API
│   ├── .env.example
│   ├── .gitignore
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx            # Root — geolocation, state, API calls
│   │   ├── App.css            # Component styles, animations
│   │   ├── index.css          # Design system, CSS variables
│   │   ├── main.jsx           # Entry point
│   │   └── components/
│   │       ├── MapView.jsx    # Google Map + markers
│   │       ├── CategoryBar.jsx # Category filter buttons
│   │       ├── PlaceCard.jsx  # Place detail card
│   │       └── LocationLoader.jsx # Geolocation loading screen
│   ├── index.html
│   ├── .env.example
│   ├── vite.config.js
│   └── package.json
│
└── README.md
```

---

## 🔌 API Reference

### `GET /api/health`
Health check endpoint.

**Response:** `{ "status": "ok", "timestamp": "..." }`

### `GET /api/nearby`
Fetch nearby places by category.

| Param  | Type   | Required | Description |
|--------|--------|----------|-------------|
| `lat`  | number | ✅ | Latitude (-90 to 90) |
| `lng`  | number | ✅ | Longitude (-180 to 180) |
| `type` | string | ✅ | One of: `cafe`, `hospital`, `gym`, `atm`, `restaurant` |

**Example:** `/api/nearby?lat=28.61&lng=77.21&type=cafe`

**Response:**
```json
{
  "places": [
    {
      "id": "ChIJ...",
      "name": "Cafe Lota",
      "address": "Gate 2, Pragati Maidan, New Delhi",
      "lat": 28.6129,
      "lng": 77.2145,
      "rating": 4.3,
      "ratingCount": 1250,
      "openNow": true,
      "icon": "https://maps.gstatic.com/..."
    }
  ],
  "cached": false
}
```

---

## 🛡️ Security

- ✅ Google Places API key **only on backend** (`process.env`)
- ✅ All `.env` files are **gitignored**
- ✅ Input params **validated** (lat/lng ranges, allowed types only)
- ✅ CORS restricts requests to frontend origin

---

## 🧰 Tech Stack

| Layer     | Technology |
|-----------|------------|
| Frontend  | React 19, Vite 7, @vis.gl/react-google-maps |
| Backend   | Node.js, Express 4 |
| Cache     | Upstash Redis (REST API) |
| APIs      | Google Maps JavaScript API, Google Places API (New) |
| Styling   | Vanilla CSS, CSS Custom Properties, Glassmorphism |

---

## 📄 License

MIT
