import { useEffect, useRef, useState } from 'react';
import type { Place } from '../lib/geocode';
import { reverseGeocode, searchPlaces } from '../lib/geocode';
import { useDebounce } from '../lib/useDebounce';

interface Props {
  onSelect: (place: Place) => void;
}

export default function LocationSearch({ onSelect }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debouncedQuery = useDebounce(query, 300);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    searchPlaces(debouncedQuery)
      .then((places) => {
        if (!cancelled) setResults(places);
      })
      .catch(() => {
        if (!cancelled) setResults([]);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function pick(place: Place) {
    onSelect(place);
    setQuery(formatPlace(place));
    setOpen(false);
  }

  function useMyLocation() {
    setError(null);
    if (!navigator.geolocation) {
      setError('Geolocation is not available in this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const place = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
          pick(place);
        } catch {
          setError('Could not resolve your location to a place name.');
        } finally {
          setLocating(false);
        }
      },
      () => {
        setError('Location permission denied — try searching instead.');
        setLocating(false);
      },
      { timeout: 10_000 },
    );
  }

  return (
    <div className="location-search" ref={containerRef}>
      <div className="location-search-row">
        <input
          type="text"
          value={query}
          placeholder="Search a city..."
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
        />
        <button type="button" onClick={useMyLocation} disabled={locating}>
          {locating ? 'Locating…' : '📍 Use my location'}
        </button>
      </div>
      {error && <p className="location-error">{error}</p>}
      {open && results.length > 0 && (
        <ul className="location-results">
          {results.map((place, i) => (
            <li key={i}>
              <button type="button" onClick={() => pick(place)}>
                {formatPlace(place)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function formatPlace(place: Place): string {
  return [place.name, place.admin1, place.country].filter(Boolean).join(', ');
}
