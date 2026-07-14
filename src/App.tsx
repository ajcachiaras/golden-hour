import { useEffect, useState } from 'react';
import './App.css';
import LocationSearch from './components/LocationSearch';
import ScoreCard from './components/ScoreCard';
import WeekForecast from './components/WeekForecast';
import type { Place } from './lib/geocode';
import { scoreSunset } from './lib/score';
import type { DayWeather } from './lib/weather';
import { fetchSunsetOutlook } from './lib/weather';

function scoreBand(score: number): string {
  if (score >= 85) return 'band-spectacular';
  if (score >= 65) return 'band-great';
  if (score >= 45) return 'band-decent';
  if (score >= 25) return 'band-meh';
  return 'band-skip';
}

export default function App() {
  const [place, setPlace] = useState<Place | null>(null);
  const [days, setDays] = useState<DayWeather[] | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!place) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchSunsetOutlook(place.latitude, place.longitude)
      .then((result) => {
        if (cancelled) return;
        setDays(result);
        setSelectedIndex(0);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load weather data for this location.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [place]);

  const selectedDay = days?.[selectedIndex] ?? null;
  const selectedScore = selectedDay ? scoreSunset(selectedDay.atSunset) : null;
  const band = selectedScore ? scoreBand(selectedScore.score) : 'band-neutral';

  return (
    <div className={`app ${band}`}>
      <header className="app-header">
        <h1>🌇 Golden Hour</h1>
        <p className="tagline">How good will tonight's sunset be?</p>
      </header>

      <LocationSearch onSelect={setPlace} />

      {!place && (
        <p className="placeholder-hint">
          Search a city or use your location to get a sunset forecast.
        </p>
      )}

      {loading && <p className="status-text">Loading sunset outlook…</p>}
      {error && <p className="status-text error">{error}</p>}

      {place && (
        <p className="current-place">
          {place.name}
          {place.admin1 ? `, ${place.admin1}` : ''}
          {place.country ? `, ${place.country}` : ''}
        </p>
      )}

      {days && selectedScore && selectedDay && (
        <>
          <WeekForecast days={days} selectedIndex={selectedIndex} onSelect={setSelectedIndex} />
          <ScoreCard score={selectedScore} sunsetTime={selectedDay.sunset} />
        </>
      )}

      <footer className="app-footer">
        <p>
          Weather data from{' '}
          <a href="https://open-meteo.com" target="_blank" rel="noreferrer">
            Open-Meteo
          </a>
          . Forecasts, not guarantees — go outside and look up.
        </p>
      </footer>
    </div>
  );
}
