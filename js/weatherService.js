/* ==========================================================================
   weatherService.js — OpenWeatherMap API client with caching
   ========================================================================== */

class WeatherService {
    constructor() {
        this.apiKey = CONFIG.API_KEY;
        this.baseUrl = CONFIG.WEATHER_BASE;
        this.geoUrl = CONFIG.GEO_BASE;
        this.memoryCache = new Map();
        this.cacheDuration = CONFIG.CACHE_DURATION;
    }

    /* ---------- Cache helpers (memory → localStorage) ---------- */

    getFromCache(key) {
        const mem = this.memoryCache.get(key);
        if (mem && Date.now() - mem.timestamp < this.cacheDuration) {
            return mem.data;
        }
        this.memoryCache.delete(key);

        const persisted = Storage.getCached(key);
        if (persisted) {
            this.memoryCache.set(key, { data: persisted, timestamp: Date.now() });
            return persisted;
        }
        return null;
    }

    saveToCache(key, data) {
        this.memoryCache.set(key, { data, timestamp: Date.now() });
        Storage.setCached(key, data);
    }

    clearCache() {
        this.memoryCache.clear();
        Storage.clearCache();
    }

    /* ---------- Demo fixtures (used when no API key) ---------- */

    getDemoCurrent(city) {
        const name = city || 'New York';
        return {
            name: name.split(',')[0].trim(),
            sys: { country: 'US', sunrise: 1706180400, sunset: 1706216400 },
            coord: { lat: 40.71, lon: -74.01 },
            weather: [{ id: 801, main: 'Clouds', description: 'few clouds', icon: '02d' }],
            main: {
                temp: 12.4,
                feels_like: 10.2,
                temp_min: 9.0,
                temp_max: 14.5,
                pressure: 1013,
                humidity: 65
            },
            wind: { speed: 4.2, deg: 315 },
            visibility: 10000,
            clouds: { all: 20 },
            dt: Math.floor(Date.now() / 1000),
            timezone: -18000,
            _demo: true
        };
    }

    getDemoForecast(city) {
        const now = Math.floor(Date.now() / 1000);
        const day = 86400;
        const samples = [
            { id: 800, desc: 'clear sky', icon: '01d', max: 14, min: 8 },
            { id: 801, desc: 'few clouds', icon: '02d', max: 13, min: 7 },
            { id: 500, desc: 'light rain', icon: '10d', max: 11, min: 6 },
            { id: 802, desc: 'scattered clouds', icon: '03d', max: 12, min: 7 },
            { id: 800, desc: 'clear sky', icon: '01d', max: 15, min: 9 }
        ];
        const list = [];
        samples.forEach((s, i) => {
            const dt = now + i * day + 12 * 3600;
            list.push({
                dt,
                main: {
                    temp: (s.max + s.min) / 2,
                    temp_min: s.min,
                    temp_max: s.max,
                    humidity: 60 + i,
                    pressure: 1010 + i
                },
                weather: [{ id: s.id, description: s.desc, icon: s.icon }],
                wind: { speed: 3 + i * 0.4 },
                dt_txt: new Date(dt * 1000).toISOString().replace('T', ' ').slice(0, 19)
            });
        });
        return {
            city: { name: (city || 'New York').split(',')[0].trim(), country: 'US' },
            list,
            _demo: true
        };
    }

    getDemoSuggestions(query) {
        const cities = [
            { name: 'New York', state: 'NY', country: 'US', lat: 40.71, lon: -74.01 },
            { name: 'London', state: '', country: 'GB', lat: 51.51, lon: -0.13 },
            { name: 'Tokyo', state: '', country: 'JP', lat: 35.68, lon: 139.69 },
            { name: 'Paris', state: '', country: 'FR', lat: 48.85, lon: 2.35 },
            { name: 'Mumbai', state: 'MH', country: 'IN', lat: 19.08, lon: 72.88 },
            { name: 'Sydney', state: 'NSW', country: 'AU', lat: -33.87, lon: 151.21 },
            { name: 'Berlin', state: '', country: 'DE', lat: 52.52, lon: 13.41 },
            { name: 'Toronto', state: 'ON', country: 'CA', lat: 43.65, lon: -79.38 }
        ];
        const q = String(query || '').toLowerCase();
        return cities
            .filter((c) => c.name.toLowerCase().includes(q))
            .slice(0, CONFIG.MAX_SUGGESTIONS);
    }

    /* ---------- HTTP ---------- */

    async fetchJson(url) {
        let response;
        try {
            response = await fetch(url);
        } catch (networkErr) {
            const err = new Error(
                'Network error — check your internet connection and try again.'
            );
            err.cause = networkErr;
            err.code = 'NETWORK';
            throw err;
        }

        if (!response.ok) {
            let message = `API Error: ${response.status}`;
            if (response.status === 401) {
                message = 'Invalid API key. Update js/config.js with a valid OpenWeatherMap key.';
            } else if (response.status === 404) {
                message = 'City not found. Check the spelling and try again.';
            } else if (response.status === 429) {
                message = 'Rate limit exceeded. Please wait a minute and try again.';
            } else if (response.status >= 500) {
                message = 'Weather service is temporarily unavailable. Try again later.';
            }
            const err = new Error(message);
            err.status = response.status;
            throw err;
        }

        return response.json();
    }

    /* ---------- Public API ---------- */

    async getCurrentWeather(city) {
        const cacheKey = `current_${String(city).toLowerCase()}`;
        const cached = this.getFromCache(cacheKey);
        if (cached) return { ...cached, _fromCache: true };

        if (CONFIG.USE_DEMO) {
            const data = this.getDemoCurrent(city);
            this.saveToCache(cacheKey, data);
            return data;
        }

        const url =
            `${this.baseUrl}/weather?q=${encodeURIComponent(city)}` +
            `&units=${CONFIG.UNITS}&appid=${this.apiKey}`;
        const data = await this.fetchJson(url);
        this.saveToCache(cacheKey, data);
        return data;
    }

    async getCurrentWeatherByCoords(lat, lon) {
        const cacheKey = `current_coords_${lat.toFixed(2)}_${lon.toFixed(2)}`;
        const cached = this.getFromCache(cacheKey);
        if (cached) return { ...cached, _fromCache: true };

        if (CONFIG.USE_DEMO) {
            const data = this.getDemoCurrent('Your Location');
            data.coord = { lat, lon };
            this.saveToCache(cacheKey, data);
            return data;
        }

        const url =
            `${this.baseUrl}/weather?lat=${lat}&lon=${lon}` +
            `&units=${CONFIG.UNITS}&appid=${this.apiKey}`;
        const data = await this.fetchJson(url);
        this.saveToCache(cacheKey, data);
        return data;
    }

    async getForecast(city) {
        const cacheKey = `forecast_${String(city).toLowerCase()}`;
        const cached = this.getFromCache(cacheKey);
        if (cached) return { ...cached, _fromCache: true };

        if (CONFIG.USE_DEMO) {
            const data = this.getDemoForecast(city);
            this.saveToCache(cacheKey, data);
            return data;
        }

        const url =
            `${this.baseUrl}/forecast?q=${encodeURIComponent(city)}` +
            `&units=${CONFIG.UNITS}&appid=${this.apiKey}`;
        const data = await this.fetchJson(url);
        this.saveToCache(cacheKey, data);
        return data;
    }

    async getForecastByCoords(lat, lon) {
        const cacheKey = `forecast_coords_${lat.toFixed(2)}_${lon.toFixed(2)}`;
        const cached = this.getFromCache(cacheKey);
        if (cached) return { ...cached, _fromCache: true };

        if (CONFIG.USE_DEMO) {
            const data = this.getDemoForecast('Your Location');
            this.saveToCache(cacheKey, data);
            return data;
        }

        const url =
            `${this.baseUrl}/forecast?lat=${lat}&lon=${lon}` +
            `&units=${CONFIG.UNITS}&appid=${this.apiKey}`;
        const data = await this.fetchJson(url);
        this.saveToCache(cacheKey, data);
        return data;
    }

    async searchCities(query) {
        const q = String(query || '').trim();
        if (q.length < 2) return [];

        const cacheKey = `geo_${q.toLowerCase()}`;
        const cached = this.getFromCache(cacheKey);
        if (cached) return cached;

        if (CONFIG.USE_DEMO) {
            const data = this.getDemoSuggestions(q);
            this.saveToCache(cacheKey, data);
            return data;
        }

        const url =
            `${this.geoUrl}/direct?q=${encodeURIComponent(q)}` +
            `&limit=${CONFIG.MAX_SUGGESTIONS}&appid=${this.apiKey}`;
        const data = await this.fetchJson(url);
        this.saveToCache(cacheKey, data);
        return data;
    }

    async loadCityWeather(city) {
        const [current, forecast] = await Promise.all([
            this.getCurrentWeather(city),
            this.getForecast(city)
        ]);
        return { current, forecast };
    }

    async loadCoordsWeather(lat, lon) {
        const [current, forecast] = await Promise.all([
            this.getCurrentWeatherByCoords(lat, lon),
            this.getForecastByCoords(lat, lon)
        ]);
        return { current, forecast };
    }
}

window.WeatherService = WeatherService;
