# SkyCast — Weather Application

**Week 4 Project: Frontend Integration & Final Project**

A responsive weather dashboard built with **vanilla HTML, CSS, and JavaScript**. It fetches real-time weather from the **OpenWeatherMap API**, shows a 5-day forecast, supports city search with autocomplete, Celsius/Fahrenheit conversion, favorite cities, geolocation, sharing, and localStorage caching.

---

## Project Overview

SkyCast connects a browser frontend to a public REST API. The goal is to practice:

- REST API basics and HTTP methods (`GET`)
- JSON parsing and data formatting
- Async JavaScript with `fetch`, `async`/`await`, and error handling
- Modular project structure (`config`, `service`, `storage`, `ui`, `app`)
- Client-side caching with `localStorage`
- Responsive UI and loading/error states
- Basic deployment concepts (GitHub Pages)

## Features

| Feature | Description |
|---|---|
| Current weather | Temperature, feels like, humidity, wind, pressure, visibility |
| 5-day forecast | Daily high/low with condition icons |
| City search | Debounced autocomplete via Geocoding API |
| Unit conversion | Toggle °C / °F (API stays metric; UI converts) |
| Favorite cities | Save/remove cities in `localStorage` |
| Use my location | Browser geolocation → weather by coordinates |
| Weather map | OpenStreetMap embed centered on the city |
| Alerts | Simple condition-based notices (storm, rain, heat, etc.) |
| Share | Web Share API or clipboard copy |
| Caching | Memory + `localStorage` cache (10 minutes) |
| Theme | Light/dark (defaults by time of day; manual toggle) |
| Demo mode | Works without an API key using sample data |
| Error handling | Friendly messages for 401 / 404 / 429 / network errors |
| Loading states | Spinner while requests are in flight |

## Setup Instructions

1. **Get a free API key** from [OpenWeatherMap](https://home.openweathermap.org/users/sign_up) → API keys. New keys can take up to ~2 hours to activate.

2. Clone the repository:

   ```bash
   git clone https://github.com/goldenmermaid2004/week4-weather-app.git
   cd week4-weather-app
   ```

3. Open `js/config.js` and replace the placeholder:

   ```js
   API_KEY: 'YOUR_API_KEY_HERE',
   ```

   with your real key (also see `.env.example` for documentation of the variable name).

4. Open `index.html` in a modern browser, **or** serve locally:

   ```bash
   python -m http.server 8000
   # then visit http://localhost:8000
   ```

5. Without a key, the app runs in **demo mode** with sample New York weather so you can still explore the UI.

> **Note:** Browser apps expose the API key in network requests. For a learning project this is acceptable; for production, proxy requests through a backend and restrict the key by HTTP referrer in the OpenWeatherMap dashboard.

## Deploy to GitHub Pages

1. Push this repo to GitHub.
2. GitHub → **Settings** → **Pages** → Source: **Deploy from a branch**.
3. Branch: `main` / folder: `/ (root)` → Save.
4. After a minute, open `https://<username>.github.io/week4-weather-app/`.
5. Ensure your OpenWeatherMap key allows the GitHub Pages domain (or keep demo mode for graders who do not set a key).

## Code Structure

```
week4-weather-app/
├── index.html
├── css/
│   ├── style.css
│   ├── weather-icons.css
│   └── responsive.css
├── js/
│   ├── app.js              # Controller / event wiring
│   ├── weatherService.js   # Fetch, cache, demo fixtures
│   ├── ui.js               # Rendering, units, theme
│   ├── storage.js          # localStorage helpers
│   └── config.js           # API key & endpoints
├── assets/
│   ├── icons/
│   └── images/
├── docs/                   # Screenshots + doc generators
├── README.md
├── .env.example
└── .gitignore
```

## API Used

| Endpoint | Purpose |
|---|---|
| `GET /data/2.5/weather` | Current conditions by city or lat/lon |
| `GET /data/2.5/forecast` | 5-day / 3-hour forecast |
| `GET /geo/1.0/direct` | City autocomplete suggestions |

Docs: [OpenWeatherMap Current Weather](https://openweathermap.org/current) · [5 Day Forecast](https://openweathermap.org/forecast5) · [Geocoding](https://openweathermap.org/api/geocoding-api)

## How to Use

1. Type a city name — pick a suggestion or press Enter.
2. Toggle **°C / °F** in the header.
3. Click the **star** on the current card to save a favorite.
4. Use **Use my location** for GPS-based weather.
5. Click **Share** to send or copy a short summary.
6. Toggle sun/moon for light/dark appearance.

## Documentation

- Full project report: `Week4-Weather-Application-Documentation.docx`
- Screenshots live in `docs/`

## License

Educational project for Week 4 coursework.
