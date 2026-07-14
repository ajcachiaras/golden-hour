# 🌇 Golden Hour

Predicts how good tonight's sunset will be for a given location, using live weather data.

Live at: https://ajcachiaras.github.io/golden-hour/

## How it works

The app pulls a 7-day hourly forecast from [Open-Meteo](https://open-meteo.com) (free, no API key)
for the searched location, picks the forecast hour closest to each day's sunset, and scores it
using known drivers of sunset color:

| Factor | Why it matters |
| --- | --- |
| High clouds (cirrus) | Thin, high clouds catch and scatter sunlight into color — a moderate amount is ideal, too little is plain, too much is overcast. |
| Low clouds near the horizon | The biggest risk factor — low cloud along the western horizon blocks the sun before it can light anything up. |
| Mid clouds | Adds texture in moderation, mutes the sky when heavy. |
| Humidity / haze | Lower humidity gives cleaner, more saturated color. |
| Atmospheric aerosols | A little particulate enhances reds/oranges; too much (smoke, heavy pollution) washes the sky out grey. |
| Visibility | Higher visibility means crisper color. |
| Precipitation probability | Rain right at sunset overrides everything else. |

Each factor is scored 0–1 against a curve tuned to how it actually affects sunset color, combined
into a weighted score out of 100, with a rain-probability penalty applied on top.

## Stack

- React + TypeScript + Vite, no backend — all requests go straight from the browser to Open-Meteo's
  free [geocoding](https://open-meteo.com/en/docs/geocoding-api), [forecast](https://open-meteo.com/en/docs),
  and [air quality](https://open-meteo.com/en/docs/air-quality-api) APIs, plus
  [BigDataCloud's](https://www.bigdatacloud.com/free-api) free reverse-geocoding for "use my location".
- Deployed to GitHub Pages via GitHub Actions on every push to `main` (`.github/workflows/deploy.yml`).

## Development

```sh
npm install
npm run dev      # local dev server
npm run build    # type-check + production build to dist/
```
