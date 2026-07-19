/* ==========================================================================
   app.js — Application controller / event wiring
   Depends on: config.js, storage.js, weatherService.js, ui.js
   ========================================================================== */

(function () {
    'use strict';

    const service = new WeatherService();
    let suggestionItems = [];
    let activeSuggestion = -1;
    let searchTimer = null;
    let currentCityName = '';

    async function boot() {
        WeatherUI.init();
        WeatherUI.renderFavorites(Storage.getFavorites());
        bindEvents();

        if (CONFIG.USE_DEMO) {
            WeatherUI.showToast('Demo mode — add API key in js/config.js for live data', 'info');
        }

        const last = Storage.getLastCity();
        await loadByCity(last);
    }

    function bindEvents() {
        const els = WeatherUI.els();

        els.searchForm?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const q = els.searchInput.value.trim();
            if (!q) return;
            WeatherUI.hideSuggestions();
            await loadByCity(q);
        });

        els.searchInput?.addEventListener('input', () => {
            const q = els.searchInput.value.trim();
            clearTimeout(searchTimer);
            activeSuggestion = -1;
            if (q.length < 2) {
                WeatherUI.hideSuggestions();
                return;
            }
            searchTimer = setTimeout(() => fetchSuggestions(q), CONFIG.SEARCH_DEBOUNCE);
        });

        els.searchInput?.addEventListener('keydown', (e) => {
            const list = document.querySelectorAll('#suggestions li');
            if (!list.length || els.suggestions.hidden) {
                if (e.key === 'Escape') WeatherUI.hideSuggestions();
                return;
            }
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                activeSuggestion = Math.min(activeSuggestion + 1, list.length - 1);
                highlightSuggestion(list);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                activeSuggestion = Math.max(activeSuggestion - 1, 0);
                highlightSuggestion(list);
            } else if (e.key === 'Enter' && activeSuggestion >= 0) {
                e.preventDefault();
                pickSuggestion(activeSuggestion);
            } else if (e.key === 'Escape') {
                WeatherUI.hideSuggestions();
            }
        });

        els.suggestions?.addEventListener('click', (e) => {
            const li = e.target.closest('li[data-index]');
            if (!li) return;
            pickSuggestion(Number(li.dataset.index));
        });

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.search-wrap')) {
                WeatherUI.hideSuggestions();
            }
        });

        els.unitCelsius?.addEventListener('click', () => WeatherUI.setUnit('celsius'));
        els.unitFahrenheit?.addEventListener('click', () => WeatherUI.setUnit('fahrenheit'));

        els.locateBtn?.addEventListener('click', locateMe);
        els.shareBtn?.addEventListener('click', shareWeather);
        els.themeToggle?.addEventListener('click', () => WeatherUI.toggleTheme());

        els.favorites?.addEventListener('click', async (e) => {
            const open = e.target.closest('.fav-open');
            const remove = e.target.closest('.fav-remove');
            if (open) {
                await loadByCity(open.dataset.city);
            } else if (remove) {
                Storage.removeFavorite(remove.dataset.city);
                WeatherUI.renderFavorites(Storage.getFavorites());
                WeatherUI.showToast('Removed from favorites');
                refreshFavoriteButton();
            }
        });

        els.currentWeather?.addEventListener('click', (e) => {
            if (e.target.closest('#retryBtn')) {
                loadByCity(Storage.getLastCity());
                return;
            }
            if (e.target.closest('#favoriteToggle') && currentCityName) {
                toggleFavorite(currentCityName);
            }
        });
    }

    function highlightSuggestion(list) {
        list.forEach((li, i) => {
            li.classList.toggle('active', i === activeSuggestion);
            if (i === activeSuggestion) {
                elsSafe().searchInput.setAttribute('aria-activedescendant', li.id);
            }
        });
    }

    function elsSafe() {
        return WeatherUI.els();
    }

    async function fetchSuggestions(query) {
        try {
            suggestionItems = await service.searchCities(query);
            WeatherUI.renderSuggestions(suggestionItems, query);
            activeSuggestion = -1;
        } catch (err) {
            console.warn('Autocomplete failed:', err);
            WeatherUI.hideSuggestions();
        }
    }

    async function pickSuggestion(index) {
        const item = suggestionItems[index];
        if (!item) return;
        const label = WeatherUI.formatCityLabel(item);
        elsSafe().searchInput.value = label;
        WeatherUI.hideSuggestions();
        await loadByCity(label);
    }

    async function loadByCity(city) {
        if (!city) return;
        WeatherUI.showLoading();
        try {
            const { current, forecast } = await service.loadCityWeather(city);
            currentCityName = current.name;
            Storage.setLastCity(current.name);
            WeatherUI.displayCurrentWeather(current);
            WeatherUI.displayForecast(forecast);
            elsSafe().searchInput.value = `${current.name}${current.sys?.country ? ', ' + current.sys.country : ''}`;
        } catch (err) {
            console.error(err);
            WeatherUI.showError(err.message || 'Failed to load weather.');
            WeatherUI.showToast(err.message || 'Failed to load weather', 'error');
        }
    }

    async function locateMe() {
        if (!navigator.geolocation) {
            WeatherUI.showToast('Geolocation is not supported by this browser', 'error');
            return;
        }
        WeatherUI.showLoading();
        WeatherUI.setStatus('Detecting your location…');
        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                try {
                    const { latitude, longitude } = pos.coords;
                    const { current, forecast } = await service.loadCoordsWeather(
                        latitude,
                        longitude
                    );
                    currentCityName = current.name;
                    Storage.setLastCity(current.name);
                    WeatherUI.displayCurrentWeather(current);
                    WeatherUI.displayForecast(forecast);
                    elsSafe().searchInput.value = `${current.name}${current.sys?.country ? ', ' + current.sys.country : ''}`;
                    WeatherUI.showToast('Location detected', 'success');
                } catch (err) {
                    WeatherUI.showError(err.message || 'Failed to load local weather.');
                }
            },
            (err) => {
                let msg = 'Unable to get your location.';
                if (err.code === 1) msg = 'Location permission denied.';
                if (err.code === 2) msg = 'Location unavailable.';
                if (err.code === 3) msg = 'Location request timed out.';
                WeatherUI.showError(msg);
                WeatherUI.showToast(msg, 'error');
            },
            { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
        );
    }

    function toggleFavorite(city) {
        if (Storage.isFavorite(city)) {
            Storage.removeFavorite(city);
            WeatherUI.showToast('Removed from favorites');
        } else {
            Storage.addFavorite(city);
            WeatherUI.showToast('Saved to favorites', 'success');
        }
        WeatherUI.renderFavorites(Storage.getFavorites());
        // Re-render current card to update star state
        const btn = document.getElementById('favoriteToggle');
        if (btn) {
            const fav = Storage.isFavorite(city);
            btn.classList.toggle('is-fav', fav);
            btn.querySelector('span').textContent = fav ? '★' : '☆';
            btn.setAttribute('aria-label', fav ? 'Remove from favorites' : 'Add to favorites');
        }
    }

    function refreshFavoriteButton() {
        const btn = document.getElementById('favoriteToggle');
        if (!btn || !currentCityName) return;
        const fav = Storage.isFavorite(currentCityName);
        btn.classList.toggle('is-fav', fav);
        btn.querySelector('span').textContent = fav ? '★' : '☆';
    }

    async function shareWeather() {
        const text = WeatherUI.getShareText();
        try {
            if (navigator.share) {
                await navigator.share({ title: 'SkyCast Weather', text });
                return;
            }
        } catch (err) {
            if (err.name === 'AbortError') return;
        }
        try {
            await navigator.clipboard.writeText(text);
            WeatherUI.showToast('Weather summary copied to clipboard', 'success');
        } catch {
            WeatherUI.showToast(text, 'info');
        }
    }

    document.addEventListener('DOMContentLoaded', boot);
})();
