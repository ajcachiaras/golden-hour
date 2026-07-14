import type { SunsetScore } from '../lib/score';

interface Props {
  score: SunsetScore;
  sunsetTime: string;
}

export default function ScoreCard({ score, sunsetTime }: Props) {
  const time = new Date(sunsetTime).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <section className="score-card">
      <div className="score-headline">
        <div className="score-number">{score.score}</div>
        <div className="score-meta">
          <div className="score-grade">{score.grade}</div>
          <div className="score-sunset-time">Sunset at {time}</div>
        </div>
      </div>
      <p className="score-summary">{score.summary}</p>
      <ul className="factor-list">
        {score.factors.map((factor) => (
          <li key={factor.key} className="factor-row">
            <div className="factor-label-row">
              <span className="factor-label">{factor.label}</span>
              <span className="factor-note">{factor.note}</span>
            </div>
            <div className="factor-bar-track">
              <div
                className="factor-bar-fill"
                style={{ width: `${Math.round(factor.score * 100)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
