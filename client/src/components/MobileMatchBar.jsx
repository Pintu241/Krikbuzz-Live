function teamShort(name = '') {
  const clean = name.trim().toUpperCase();
  if (clean.startsWith('INDIA')) return 'IND';
  if (clean.startsWith('AUSTRALIA')) return 'AUS';
  return clean.slice(0, 3) || 'TM';
}

function ballBadgeClass(b) {
  if (!b) return '';
  if (b.wicket) return 'wicket';
  if (b.runs === 6) return 'six';
  if (b.runs === 4) return 'four';
  return '';
}

function ballLabel(b) {
  if (!b) return '·';
  if (b.wicket) return 'W';
  return String(b.runs);
}

export default function MobileMatchBar({ match, balls, status }) {
  if (!match) return null;
  const latest = balls.length ? balls[balls.length - 1] : null;
  const isLive = status === 'Live' && (match.status || 'live').toLowerCase() === 'live';

  return (
    <a
      href="#scoreboard"
      className="mobile-match-bar"
      aria-label="Live match summary, tap to jump to scoreboard"
    >
      <div className="mmb-left">
        <span className={`mmb-dot ${isLive ? 'is-live' : ''}`} aria-hidden="true" />
        <strong className="mmb-team">{teamShort(match.homeTeam)}</strong>
        <span className="mmb-score">
          {match.runs ?? 0}/{match.wickets ?? 0}
        </span>
        <span className="mmb-overs">({match.overs || '0.0'})</span>
      </div>

      <div className="mmb-right">
        <span className="mmb-crr">CRR {match.runRate || '0.00'}</span>
        {latest && (
          <span className={`mmb-ball ${ballBadgeClass(latest)}`}>
            {ballLabel(latest)}
          </span>
        )}
      </div>
    </a>
  );
}
