import type { DayWeather } from '../lib/weather';
import { scoreSunset } from '../lib/score';

interface Props {
  days: DayWeather[];
  selectedIndex: number;
  onSelect: (index: number) => void;
}

export default function WeekForecast({ days, selectedIndex, onSelect }: Props) {
  return (
    <div className="week-forecast">
      {days.map((day, i) => {
        const { score } = scoreSunset(day.atSunset);
        const label = new Date(day.date + 'T12:00:00').toLocaleDateString(undefined, {
          weekday: 'short',
        });
        return (
          <button
            key={day.date}
            type="button"
            className={`week-day${i === selectedIndex ? ' selected' : ''}`}
            onClick={() => onSelect(i)}
          >
            <span className="week-day-label">{i === 0 ? 'Today' : label}</span>
            <span className="week-day-score">{score}</span>
          </button>
        );
      })}
    </div>
  );
}
