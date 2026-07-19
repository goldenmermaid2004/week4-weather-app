/* ==========================================================================
   ui.js — DOM rendering, loading/error states, unit conversion display
   ========================================================================== */

const WeatherUI = (() => {
    'use strict';

    const els = {};
    let currentUnit = 'celsius';
    let lastCurrent = null;
    let lastForecast = null;
    let lastCityLabel = '';

    function init() {
        els.currentWeather = document.getElementById('currentWeather');
        els.forecast = document.getElementById('forecast');
        els.searchInput = document.getElementById('searchInput');
        els.searchForm = document.getElementById('searchForm');
        els.suggestions = document.getElementById('suggestions');
        els.unitCelsius = document.getElementById('unitCelsius');
        els.unitFahrenheit = document.getElementById('unitFahrenheit');
        els.favorites = document.getElementById('favorites');
        els.favoriteBtn = document.getElementById('favoriteBtn');
        els.locateBtn = document.getElementById('locateBtn');
        els.shareBtn = document.getElementById('shareBtn');
        els.themeToggle = document.getElementById('themeToggle');
        els.statusBar = document.getElementById('statusBar');
        els.toast = document.getElementById('toast');
        els.demoBanner = document.getElementById('demoBanner');
        els.mapFrame = document.getElementById('weatherMap');
        els.alerts = document.getElementById('alerts');

        currentUnit = Storage.getUnit();
        updateUnitButtons();
        applyTheme(resolveTheme());
    }

    /* ---------- Theme (time-based + manual) ---------- */

    function resolveTheme() {
        const saved = Storage.getTheme();
        if (saved === 'light' || saved === 'dark') return saved;
        const hour = new Date().getHours();
        return hour >= 6 && hour < 18 ? 'light' : 'dark';
    }

    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        if (els.themeToggle) {
            els.themeToggle.setAttribute(
                'aria-label',
                theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            );
            els.themeToggle.title =
                theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
        }
    }

    function toggleTheme() {
        const next =
            document.documentElement.getAttribute('data-theme') === 'dark'
                ? 'light'
                : 'dark';
        Storage.setTheme(next);
        applyTheme(next);
    }

    /* ---------- Units ---------- */

    function updateUnitButtons() {
        if (!els.unitCelsius) return;
        els.unitCelsius.classList.toggle('active', currentUnit === 'celsius');
        els.unitFahrenheit.classList.toggle('active', currentUnit === 'fahrenheit');
        els.unitCelsius.setAttribute('aria-pressed', currentUnit === 'celsius');
        els.unitFahrenheit.setAttribute('aria-pressed', currentUnit === 'fahrenheit');
    }

    function setUnit(unit) {
        currentUnit = unit === 'fahrenheit' ? 'fahrenheit' : 'celsius';
        Storage.setUnit(currentUnit);
        updateUnitButtons();
        if (lastCurrent) displayCurrentWeather(lastCurrent);
        if (lastForecast) displayForecast(lastForecast);
    }

    function convertTemp(tempC) {
        if (currentUnit === 'celsius') return Math.round(tempC);
        return Math.round((tempC * 9) / 5 + 32);
    }

    function unitSymbol() {
        return currentUnit === 'celsius' ? 'C' : 'F';
    }

    function convertWind(mps) {
        // Display as km/h for readability
        return Math.round(mps * 3.6);
    }

    function windDirection(deg) {
        if (deg == null) return '';
        const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
        return dirs[Math.round(deg / 45) % 8];
    }

    function weatherIconClass(id, iconCode) {
        const isNight = iconCode && String(iconCode).endsWith('n');
        if (id >= 200 && id < 300) return 'icon-thunder';
        if (id >= 300 && id < 400) return 'icon-drizzle';
        if (id >= 500 && id < 600) return 'icon-rain';
        if (id >= 600 && id < 700) return 'icon-snow';
        if (id >= 700 && id < 800) return 'icon-mist';
        if (id === 800) return isNight ? 'icon-clear-night' : 'icon-clear';
        if (id === 801) return isNight ? 'icon-few-night' : 'icon-few';
        if (id === 802) return 'icon-scattered';
        if (id >= 803) return 'icon-clouds';
        return 'icon-few';
    }

    function formatUpdated(dt) {
        const d = new Date((dt || Math.floor(Date.now() / 1000)) * 1000);
        return d.toLocaleString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    /* ---------- Rendering ---------- */

    function showLoading() {
        if (els.currentWeather) {
            els.currentWeather.innerHTML = `
                <div class="state state-loading" role="status" aria-live="polite">
                    <div class="spinner" aria-hidden="true"></div>
                    <p>Loading weather data...</p>
                </div>`;
        }
        if (els.forecast) els.forecast.innerHTML = '';
        if (els.alerts) els.alerts.innerHTML = '';
        setStatus('Fetching weather…');
    }

    function showError(message) {
        if (els.currentWeather) {
            els.currentWeather.innerHTML = `
                <div class="state state-error" role="alert">
                    <div class="weather-icon icon-refresh" aria-hidden="true"></div>
                    <h2>Something went wrong</h2>
                    <p>${escapeHtml(message)}</p>
                    <button type="button" class="btn btn-primary" id="retryBtn">Try Again</button>
                </div>`;
        }
        if (els.forecast) els.forecast.innerHTML = '';
        setStatus('Error');
    }

    function displayCurrentWeather(weatherData) {
        lastCurrent = weatherData;
        const temp = convertTemp(weatherData.main.temp);
        const feels = convertTemp(weatherData.main.feels_like);
        const w = weatherData.weather[0];
        const iconCls = weatherIconClass(w.id, w.icon);
        const city = `${weatherData.name}${weatherData.sys?.country ? ', ' + weatherData.sys.country : ''}`;
        lastCityLabel = city;
        const favorite = Storage.isFavorite(weatherData.name);

        const html = `
            <article class="weather-card current-card weather-enter">
                <header class="card-header">
                    <div>
                        <p class="eyebrow">Current weather</p>
                        <h2 id="cityTitle">${escapeHtml(city)}</h2>
                        <p class="updated">Updated ${formatUpdated(weatherData.dt)}</p>
                    </div>
                    <button type="button" class="icon-btn favorite-toggle ${favorite ? 'is-fav' : ''}"
                            id="favoriteToggle" aria-label="${favorite ? 'Remove from favorites' : 'Add to favorites'}"
                            title="${favorite ? 'Remove favorite' : 'Save favorite'}">
                        <span aria-hidden="true">${favorite ? '★' : '☆'}</span>
                    </button>
                </header>
                <div class="weather-main">
                    <div class="weather-icon ${iconCls}" aria-hidden="true"></div>
                    <div class="temperature-block">
                        <div class="temperature">${temp}<span class="degree">°${unitSymbol()}</span></div>
                        <div class="condition">${escapeHtml(capitalize(w.description))}</div>
                        <div class="feels">Feels like ${feels}°${unitSymbol()}</div>
                    </div>
                </div>
                <div class="weather-details">
                    <div class="detail"><span class="label">Humidity</span><span class="value">${weatherData.main.humidity}%</span></div>
                    <div class="detail"><span class="label">Wind</span><span class="value">${convertWind(weatherData.wind.speed)} km/h ${windDirection(weatherData.wind.deg)}</span></div>
                    <div class="detail"><span class="label">Pressure</span><span class="value">${weatherData.main.pressure} hPa</span></div>
                    <div class="detail"><span class="label">Visibility</span><span class="value">${weatherData.visibility != null ? (weatherData.visibility / 1000).toFixed(1) + ' km' : '—'}</span></div>
                </div>
                ${weatherData._demo ? '<p class="demo-note">Demo data — add your OpenWeatherMap API key in <code>js/config.js</code> for live weather.</p>' : ''}
                ${weatherData._fromCache ? '<p class="cache-note">Served from cache</p>' : ''}
            </article>`;

        els.currentWeather.innerHTML = html;
        updateMap(weatherData.coord?.lat, weatherData.coord?.lon, city);
        updateAlerts(weatherData);
        setStatus(`Showing weather for ${city}`);
        if (els.demoBanner) {
            els.demoBanner.hidden = !CONFIG.USE_DEMO;
        }
    }

    function groupForecastByDay(forecastList) {
        const days = {};
        forecastList.forEach((item) => {
            const date = new Date(item.dt * 1000).toDateString();
            if (!days[date]) {
                days[date] = {
                    dt: item.dt,
                    weather: item.weather,
                    temps: [item.main.temp_min, item.main.temp_max],
                    main: item.main
                };
            } else {
                days[date].temps.push(item.main.temp_min, item.main.temp_max);
                // Prefer midday-ish description when available
                const hour = new Date(item.dt * 1000).getHours();
                if (hour >= 11 && hour <= 14) {
                    days[date].weather = item.weather;
                }
            }
        });
        return Object.values(days).map((day) => ({
            dt: day.dt,
            weather: day.weather,
            main: {
                temp_min: Math.min(...day.temps),
                temp_max: Math.max(...day.temps)
            }
        }));
    }

    function displayForecast(forecastData) {
        lastForecast = forecastData;
        const daily = groupForecastByDay(forecastData.list || []).slice(0, 5);
        if (!daily.length) {
            els.forecast.innerHTML = '';
            return;
        }

        let html = '<div class="forecast-container" role="list">';
        daily.forEach((day) => {
            const date = new Date(day.dt * 1000);
            const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
            const dayNum = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            const tempMin = convertTemp(day.main.temp_min);
            const tempMax = convertTemp(day.main.temp_max);
            const w = day.weather[0];
            const iconCls = weatherIconClass(w.id, w.icon);
            html += `
                <article class="forecast-day weather-enter" role="listitem">
                    <div class="day-name">${dayName}</div>
                    <div class="day-date">${dayNum}</div>
                    <div class="weather-icon ${iconCls}" aria-hidden="true"></div>
                    <div class="temps">
                        <span class="temp-max">${tempMax}°</span>
                        <span class="temp-min">${tempMin}°</span>
                    </div>
                    <div class="condition">${escapeHtml(capitalize(w.description))}</div>
                </article>`;
        });
        html += '</div>';
        els.forecast.innerHTML = html;
    }

    function updateMap(lat, lon, label) {
        if (!els.mapFrame || lat == null || lon == null) return;
        const zoom = 8;
        // OpenStreetMap embed — no API key required
        const delta = 0.35;
        const bbox = `${lon - delta}%2C${lat - delta}%2C${lon + delta}%2C${lat + delta}`;
        els.mapFrame.src =
            `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lon}`;
        els.mapFrame.title = `Map of ${label || 'location'}`;
        const section = document.getElementById('mapSection');
        if (section) section.hidden = false;
    }

    function updateAlerts(weatherData) {
        if (!els.alerts) return;
        const id = weatherData.weather?.[0]?.id;
        const alerts = [];
        if (id >= 200 && id < 300) {
            alerts.push({ level: 'warn', text: 'Thunderstorm conditions possible. Stay indoors if severe.' });
        } else if (id >= 500 && id < 600) {
            alerts.push({ level: 'info', text: 'Rain expected. Carry an umbrella and drive carefully.' });
        } else if (id >= 600 && id < 700) {
            alerts.push({ level: 'warn', text: 'Snow conditions. Roads may be slippery.' });
        } else if (id >= 700 && id < 800) {
            alerts.push({ level: 'info', text: 'Reduced visibility due to atmospheric conditions.' });
        } else if (weatherData.main?.temp >= 35) {
            alerts.push({ level: 'warn', text: 'Extreme heat. Stay hydrated and limit outdoor activity.' });
        } else if (weatherData.main?.temp <= 0) {
            alerts.push({ level: 'info', text: 'Freezing temperatures. Dress warmly.' });
        }

        if (!alerts.length) {
            els.alerts.innerHTML = '';
            els.alerts.hidden = true;
            return;
        }
        els.alerts.hidden = false;
        els.alerts.innerHTML = alerts
            .map(
                (a) =>
                    `<div class="alert alert-${a.level}" role="status"><strong>Weather notice</strong> — ${escapeHtml(a.text)}</div>`
            )
            .join('');
    }

    function renderSuggestions(items, query) {
        if (!els.suggestions) return;
        if (!items || !items.length) {
            hideSuggestions();
            return;
        }
        els.suggestions.innerHTML = items
            .map((item, i) => {
                const label = formatCityLabel(item);
                return `<li role="option" id="sug-${i}" data-index="${i}" data-query="${escapeAttr(label)}">
                    <span class="sug-name">${highlightMatch(item.name, query)}</span>
                    <span class="sug-meta">${escapeHtml([item.state, item.country].filter(Boolean).join(', '))}</span>
                </li>`;
            })
            .join('');
        els.suggestions.hidden = false;
        els.searchInput.setAttribute('aria-expanded', 'true');
    }

    function hideSuggestions() {
        if (!els.suggestions) return;
        els.suggestions.innerHTML = '';
        els.suggestions.hidden = true;
        els.searchInput?.setAttribute('aria-expanded', 'false');
    }

    function renderFavorites(list) {
        if (!els.favorites) return;
        if (!list.length) {
            els.favorites.innerHTML =
                '<p class="favorites-empty">No favorites yet — star a city to save it.</p>';
            return;
        }
        els.favorites.innerHTML = `
            <div class="favorites-list" role="list">
                ${list
                    .map(
                        (city) => `
                    <div class="favorite-chip" role="listitem">
                        <button type="button" class="fav-open" data-city="${escapeAttr(city)}">${escapeHtml(city)}</button>
                        <button type="button" class="fav-remove" data-city="${escapeAttr(city)}" aria-label="Remove ${escapeAttr(city)}">×</button>
                    </div>`
                    )
                    .join('')}
            </div>`;
    }

    function setStatus(text) {
        if (els.statusBar) els.statusBar.textContent = text;
    }

    function showToast(message, type = 'info') {
        if (!els.toast) return;
        els.toast.textContent = message;
        els.toast.className = `toast toast-${type} show`;
        clearTimeout(showToast._t);
        showToast._t = setTimeout(() => {
            els.toast.classList.remove('show');
        }, 2800);
    }

    function getShareText() {
        if (!lastCurrent) return 'Check the weather on SkyCast!';
        const t = convertTemp(lastCurrent.main.temp);
        return `Weather in ${lastCityLabel}: ${t}°${unitSymbol()}, ${lastCurrent.weather[0].description}. Via SkyCast.`;
    }

    function getLastCityLabel() {
        return lastCityLabel;
    }

    function getCurrentUnit() {
        return currentUnit;
    }

    /* ---------- Helpers ---------- */

    function formatCityLabel(item) {
        return [item.name, item.state, item.country].filter(Boolean).join(', ');
    }

    function capitalize(str) {
        return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function escapeAttr(str) {
        return escapeHtml(str).replace(/'/g, '&#39;');
    }

    function highlightMatch(name, query) {
        const safe = escapeHtml(name);
        const q = String(query || '').trim();
        if (!q) return safe;
        const idx = name.toLowerCase().indexOf(q.toLowerCase());
        if (idx < 0) return safe;
        const before = escapeHtml(name.slice(0, idx));
        const match = escapeHtml(name.slice(idx, idx + q.length));
        const after = escapeHtml(name.slice(idx + q.length));
        return `${before}<mark>${match}</mark>${after}`;
    }

    return {
        init,
        showLoading,
        showError,
        displayCurrentWeather,
        displayForecast,
        renderSuggestions,
        hideSuggestions,
        renderFavorites,
        setUnit,
        toggleTheme,
        showToast,
        setStatus,
        getShareText,
        getLastCityLabel,
        getCurrentUnit,
        formatCityLabel,
        els: () => els
    };
})();

window.WeatherUI = WeatherUI;
