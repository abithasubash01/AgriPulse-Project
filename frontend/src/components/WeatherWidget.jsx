import React, { useState, useEffect, useCallback } from 'react';
import {
  CloudSun,
  Thermometer,
  Droplets,
  Wind,
  CloudRain,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// ── Follows the same pattern used by farmerService.js and AppContext.jsx ──
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Map weather condition strings to an emoji for quick visual scanning
const conditionEmoji = (condition = '') => {
  const c = condition.toLowerCase();
  if (c.includes('thunder'))  return '⛈️';
  if (c.includes('heavy rain')) return '🌧️';
  if (c.includes('rain') || c.includes('drizzle')) return '🌦️';
  if (c.includes('fog'))      return '🌫️';
  if (c.includes('overcast')) return '☁️';
  if (c.includes('cloud'))    return '⛅';
  if (c.includes('clear') || c.includes('sunny')) return '☀️';
  return '🌤️';
};

export const WeatherWidget = () => {
  const { user } = useAuth();

  const [weather, setWeather]     = useState(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);
  const [isLive, setIsLive]       = useState(false);
  const [lastFetched, setLastFetched] = useState(null);

  // Derive location from logged-in user's district, fall back to 'Nashik'
  const location = user?.district || 'Nashik';

  const fetchWeather = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(
        `${API_URL}/weather/${encodeURIComponent(location)}`,
        { signal: AbortSignal.timeout(8000) }   // 8 s timeout
      );

      if (!res.ok) {
        throw new Error(`Weather API returned ${res.status}`);
      }

      const json = await res.json();
      const data = json?.data;

      if (!data) {
        throw new Error('Unexpected response shape from weather API');
      }

      setWeather(data);
      setIsLive(data.source === 'live-meteo');
      setLastFetched(new Date());
    } catch (err) {
      console.error('WeatherWidget fetch error:', err);
      setError(err.message || 'Could not load weather data');
    } finally {
      setLoading(false);
    }
  }, [location]);

  // Fetch on mount and whenever the user's location changes
  useEffect(() => {
    fetchWeather();
  }, [fetchWeather]);

  // ── Loading state ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="glass-panel rounded-2xl p-6 border border-cyan-500/20">
        <div className="flex items-center justify-center space-x-3 py-8 text-cyan-400">
          <RefreshCw className="w-5 h-5 animate-spin" />
          <span className="text-sm font-mono font-bold animate-pulse">
            Fetching live weather for {location}…
          </span>
        </div>
      </div>
    );
  }

  // ── Error state ────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="glass-panel rounded-2xl p-6 border border-red-500/20 space-y-4">
        <div className="flex items-center gap-2 text-red-400">
          <AlertTriangle className="w-5 h-5" />
          <span className="font-bold text-sm">Weather data unavailable</span>
        </div>
        <p className="text-xs text-gray-400">{error}</p>
        <button
          onClick={fetchWeather}
          className="px-4 py-2 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300
                     hover:bg-red-900/40 text-xs font-bold transition-all flex items-center gap-2"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </button>
      </div>
    );
  }

  // ── Derive display values from live API response ───────────────────────────
  const rainProb    = weather.forecast?.[0]?.rainProb ?? 0;   // first day's rain %
  // humidity comes as "62%" string from backend; strip % for display if needed
  const humidityRaw = weather.humidity ?? '—';

  // ── Successful data render ─────────────────────────────────────────────────
  return (
    <div className="glass-panel rounded-2xl p-6 border border-cyan-500/20 space-y-6">

      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4
                      border-b border-gray-800 gap-3">
        <div>
          <h3 className="text-xl font-bold text-white font-tech flex items-center gap-2">
            <CloudSun className="w-6 h-6 text-amber-400" />
            Weather &amp; Crop Harvest Advisory
          </h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Real-time micro-climate forecast for{' '}
            <span className="text-cyan-300 font-semibold">
              {weather.location || location}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Live / fallback badge */}
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 ${
              isLive
                ? 'bg-emerald-500/20 text-[#00FF88] border-emerald-500/40'
                : 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40'
            }`}
          >
            {isLive ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            {isLive ? 'Live · Open-Meteo' : 'Fallback data'}
          </span>

          {/* Refresh button */}
          <button
            onClick={fetchWeather}
            title="Refresh weather"
            className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-400
                       hover:text-cyan-300 transition-all border border-gray-700"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Weather Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

        {/* Temperature */}
        <div className="p-4 rounded-xl bg-gray-900/80 border border-gray-800 flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400">
            <Thermometer className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-gray-400 uppercase font-bold">Temperature</span>
            <p className="text-xl font-extrabold text-white font-tech">
              {weather.temperature}°C
            </p>
            <p className="text-[10px] text-gray-500">
              Feels {weather.feelsLike}°C
            </p>
          </div>
        </div>

        {/* Rain Probability (from first forecast day) */}
        <div className="p-4 rounded-xl bg-gray-900/80 border border-gray-800 flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-400">
            <CloudRain className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-gray-400 uppercase font-bold">Rain Chance</span>
            <p className="text-xl font-extrabold text-cyan-300 font-tech">
              {rainProb}%
            </p>
            <p className="text-[10px] text-gray-500">{weather.precipitation} today</p>
          </div>
        </div>

        {/* Humidity */}
        <div className="p-4 rounded-xl bg-gray-900/80 border border-gray-800 flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/20 text-[#00FF88]">
            <Droplets className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-gray-400 uppercase font-bold">Humidity</span>
            <p className="text-xl font-extrabold text-white font-tech">
              {humidityRaw}
            </p>
          </div>
        </div>

        {/* Wind Speed */}
        <div className="p-4 rounded-xl bg-gray-900/80 border border-gray-800 flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400">
            <Wind className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-gray-400 uppercase font-bold">Wind Speed</span>
            <p className="text-xl font-extrabold text-white font-tech">
              {weather.windSpeed}
            </p>
          </div>
        </div>

      </div>

      {/* 5-Day Forecast strip (if available) */}
      {Array.isArray(weather.forecast) && weather.forecast.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {weather.forecast.map((day, i) => (
            <div
              key={i}
              className="flex flex-col items-center p-2.5 rounded-xl bg-gray-900/60
                         border border-gray-800 text-center"
            >
              <span className="text-[10px] text-gray-400 font-bold truncate w-full text-center">
                {i === 0 ? 'Today' : day.date?.slice(5) ?? `Day ${i + 1}`}
              </span>
              <span className="text-xl mt-1">{conditionEmoji(day.condition)}</span>
              <span className="text-xs font-bold text-white font-tech mt-1">
                {day.maxTemp}° <span className="text-gray-500 font-normal">{day.minTemp}°</span>
              </span>
              <span className="text-[10px] text-cyan-400 mt-0.5">{day.rainProb}% 🌧</span>
            </div>
          ))}
        </div>
      )}

      {/* Agricultural Advisory from backend */}
      <div className="p-4 rounded-2xl bg-cyan-950/30 border border-cyan-500/30 space-y-2">
        <h4 className="text-xs font-extrabold text-cyan-300 uppercase tracking-wider
                       flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-[#00FF88]" /> Daily Agri Action Tip
        </h4>
        <p className="text-xs text-gray-200">{weather.advisory}</p>
      </div>

      {/* Last fetched timestamp */}
      {lastFetched && (
        <p className="text-[10px] text-gray-600 text-right">
          Last updated: {lastFetched.toLocaleTimeString()}
        </p>
      )}

    </div>
  );
};
