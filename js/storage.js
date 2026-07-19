/* ==========================================================================
   storage.js — localStorage helpers (cache, favorites, preferences)
   ========================================================================== */

const Storage = (() => {
    'use strict';

    function read(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            if (raw === null) return fallback;
            return JSON.parse(raw);
        } catch (err) {
            console.warn('Storage read failed:', key, err);
            return fallback;
        }
    }

    function write(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (err) {
            console.warn('Storage write failed:', key, err);
            return false;
        }
    }

    function remove(key) {
        try {
            localStorage.removeItem(key);
        } catch (err) {
            console.warn('Storage remove failed:', key, err);
        }
    }

    /* ---------- Weather cache (persisted Map-like object) ---------- */

    function getCacheStore() {
        return read(CONFIG.STORAGE.CACHE, {});
    }

    function saveCacheStore(store) {
        write(CONFIG.STORAGE.CACHE, store);
    }

    function getCached(key) {
        const store = getCacheStore();
        const entry = store[key];
        if (!entry) return null;
        if (Date.now() - entry.timestamp > CONFIG.CACHE_DURATION) {
            delete store[key];
            saveCacheStore(store);
            return null;
        }
        return entry.data;
    }

    function setCached(key, data) {
        const store = getCacheStore();
        store[key] = { data, timestamp: Date.now() };
        saveCacheStore(store);
    }

    function clearCache() {
        remove(CONFIG.STORAGE.CACHE);
    }

    /* ---------- Favorites ---------- */

    function getFavorites() {
        const list = read(CONFIG.STORAGE.FAVORITES, []);
        return Array.isArray(list) ? list : [];
    }

    function saveFavorites(list) {
        write(CONFIG.STORAGE.FAVORITES, list);
    }

    function addFavorite(city) {
        const name = String(city).trim();
        if (!name) return getFavorites();
        const list = getFavorites().filter(
            (c) => c.toLowerCase() !== name.toLowerCase()
        );
        list.unshift(name);
        saveFavorites(list.slice(0, 12));
        return getFavorites();
    }

    function removeFavorite(city) {
        const list = getFavorites().filter(
            (c) => c.toLowerCase() !== String(city).toLowerCase()
        );
        saveFavorites(list);
        return list;
    }

    function isFavorite(city) {
        return getFavorites().some(
            (c) => c.toLowerCase() === String(city).toLowerCase()
        );
    }

    /* ---------- Preferences ---------- */

    function getUnit() {
        const unit = localStorage.getItem(CONFIG.STORAGE.UNIT);
        return unit === 'fahrenheit' ? 'fahrenheit' : 'celsius';
    }

    function setUnit(unit) {
        localStorage.setItem(
            CONFIG.STORAGE.UNIT,
            unit === 'fahrenheit' ? 'fahrenheit' : 'celsius'
        );
    }

    function getLastCity() {
        return localStorage.getItem(CONFIG.STORAGE.LAST_CITY) || CONFIG.DEFAULT_CITY;
    }

    function setLastCity(city) {
        localStorage.setItem(CONFIG.STORAGE.LAST_CITY, city);
    }

    function getTheme() {
        return localStorage.getItem(CONFIG.STORAGE.THEME); // 'light' | 'dark' | null (auto)
    }

    function setTheme(theme) {
        if (theme === null || theme === 'auto') {
            remove(CONFIG.STORAGE.THEME);
        } else {
            localStorage.setItem(CONFIG.STORAGE.THEME, theme);
        }
    }

    return {
        getCached,
        setCached,
        clearCache,
        getFavorites,
        addFavorite,
        removeFavorite,
        isFavorite,
        getUnit,
        setUnit,
        getLastCity,
        setLastCity,
        getTheme,
        setTheme
    };
})();

window.Storage = Storage;
