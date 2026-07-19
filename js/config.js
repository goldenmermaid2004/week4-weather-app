/* ==========================================================================
   config.js — API configuration
   Get a free key at https://home.openweathermap.org/api_keys
   For GitHub Pages, set API_KEY below (client-side keys are visible;
   free-tier keys with domain restrictions are acceptable for this project).
   ========================================================================== */

const CONFIG = {
    /** Paste your OpenWeatherMap API key here */
    API_KEY: 'YOUR_API_KEY_HERE',

    /** OpenWeatherMap base URLs */
    WEATHER_BASE: 'https://api.openweathermap.org/data/2.5',
    GEO_BASE: 'https://api.openweathermap.org/geo/1.0',

    /** Units requested from the API (always metric; UI converts to °F) */
    UNITS: 'metric',

    /** In-memory + localStorage cache lifetime (ms) */
    CACHE_DURATION: 10 * 60 * 1000,

    /** Autocomplete debounce (ms) */
    SEARCH_DEBOUNCE: 300,

    /** Max autocomplete suggestions */
    MAX_SUGGESTIONS: 6,

    /** Default city when nothing is cached */
    DEFAULT_CITY: 'New York',

    /** localStorage keys */
    STORAGE: {
        CACHE: 'weatherApp_cache',
        FAVORITES: 'weatherApp_favorites',
        UNIT: 'weatherApp_unit',
        LAST_CITY: 'weatherApp_lastCity',
        THEME: 'weatherApp_theme'
    },

    /**
     * When true (or when API_KEY is still the placeholder), the app uses
     * built-in sample data so the UI can be reviewed without a live key.
     */
    get USE_DEMO() {
        return !this.API_KEY || this.API_KEY === 'YOUR_API_KEY_HERE';
    }
};

window.CONFIG = CONFIG;
