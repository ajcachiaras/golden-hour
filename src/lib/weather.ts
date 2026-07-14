export interface HourlyPoint {
  time: string;
  cloudLow: number;
  cloudMid: number;
  cloudHigh: number;
  humidity: number;
  visibilityKm: number;
  precipProbability: number;
  aod: number | null;
}

export interface DayWeather {
  date: string;
  sunset: string;
  atSunset: HourlyPoint;
}

interface ForecastResponse {
  hourly: {
    time: string[];
    cloud_cover_low: number[];
    cloud_cover_mid: number[];
    cloud_cover_high: number[];
    relative_humidity_2m: number[];
    visibility: number[];
    precipitation_probability: number[];
  };
  daily: {
    time: string[];
    sunset: string[];
  };
}

interface AirQualityResponse {
  hourly: {
    time: string[];
    aerosol_optical_depth: number[];
  };
}

/** Finds the hourly array index whose timestamp is closest to `target`. */
function closestIndex(times: string[], target: string): number {
  const targetMs = new Date(target).getTime();
  let bestIdx = 0;
  let bestDiff = Infinity;
  for (let i = 0; i < times.length; i++) {
    const diff = Math.abs(new Date(times[i]).getTime() - targetMs);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export async function fetchSunsetOutlook(
  lat: number,
  lon: number,
  days = 7,
): Promise<DayWeather[]> {
  const forecastUrl = new URL('https://api.open-meteo.com/v1/forecast');
  forecastUrl.searchParams.set('latitude', String(lat));
  forecastUrl.searchParams.set('longitude', String(lon));
  forecastUrl.searchParams.set(
    'hourly',
    [
      'cloud_cover_low',
      'cloud_cover_mid',
      'cloud_cover_high',
      'relative_humidity_2m',
      'visibility',
      'precipitation_probability',
    ].join(','),
  );
  forecastUrl.searchParams.set('daily', 'sunset');
  forecastUrl.searchParams.set('timezone', 'auto');
  forecastUrl.searchParams.set('forecast_days', String(days));

  const airQualityUrl = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  airQualityUrl.searchParams.set('latitude', String(lat));
  airQualityUrl.searchParams.set('longitude', String(lon));
  airQualityUrl.searchParams.set('hourly', 'aerosol_optical_depth');
  airQualityUrl.searchParams.set('timezone', 'auto');
  airQualityUrl.searchParams.set('forecast_days', String(days));

  const [forecastRes, airQualityRes] = await Promise.all([
    fetch(forecastUrl),
    fetch(airQualityUrl).catch(() => null),
  ]);

  if (!forecastRes.ok) throw new Error(`Weather forecast failed: ${forecastRes.status}`);
  const forecast: ForecastResponse = await forecastRes.json();

  let airQuality: AirQualityResponse | null = null;
  if (airQualityRes && airQualityRes.ok) {
    airQuality = await airQualityRes.json();
  }

  return forecast.daily.time.map((date, dayIdx) => {
    const sunset = forecast.daily.sunset[dayIdx];
    const idx = closestIndex(forecast.hourly.time, sunset);

    let aod: number | null = null;
    if (airQuality) {
      const aqIdx = closestIndex(airQuality.hourly.time, sunset);
      const val = airQuality.hourly.aerosol_optical_depth[aqIdx];
      aod = typeof val === 'number' && !Number.isNaN(val) ? val : null;
    }

    return {
      date,
      sunset,
      atSunset: {
        time: forecast.hourly.time[idx],
        cloudLow: forecast.hourly.cloud_cover_low[idx],
        cloudMid: forecast.hourly.cloud_cover_mid[idx],
        cloudHigh: forecast.hourly.cloud_cover_high[idx],
        humidity: forecast.hourly.relative_humidity_2m[idx],
        visibilityKm: forecast.hourly.visibility[idx] / 1000,
        precipProbability: forecast.hourly.precipitation_probability[idx],
        aod,
      },
    };
  });
}
