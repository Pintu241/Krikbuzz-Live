function teamCode(name = '') {
  const clean = name.trim().toUpperCase();
  if (clean.startsWith('INDIA')) return 'IND';
  if (clean.startsWith('AUSTRALIA')) return 'AUS';
  return clean.slice(0, 3) || 'TM';
}

function TeamLogo({ name, variant }) {
  const code = teamCode(name);
  return (
    <div className={`espn-logo ${variant}`} aria-hidden="true">
      <svg className="espn-logo-ring" viewBox="0 0 48 48" fill="none">
        <rect
          x="2"
          y="2"
          width="44"
          height="44"
          rx="13"
          stroke="currentColor"
          strokeOpacity="0.28"
          strokeWidth="1.5"
        />
      </svg>
      <span>{code}</span>
    </div>
  );
}

function ballBadgeClass(b) {
  if (b.wicket) return 'wicket';
  if (b.runs === 6) return 'six';
  if (b.runs === 4) return 'four';
  return '';
}

function ballLabel(b) {
  if (b.wicket) return 'W';
  return String(b.runs);
}

function outcomeText(b) {
  if (!b) return 'Waiting for first ball…';
  if (b.wicket) return 'WICKET';
  if (b.runs === 6) return 'SIX';
  if (b.runs === 4) return 'FOUR';
  if (b.runs === 0) return 'DOT BALL';
  return `${b.runs} RUN${b.runs === 1 ? '' : 'S'}`;
}

export default function Scoreboard({ match, balls, status, user, onSimulate }) {
  const latest = balls.length ? balls[balls.length - 1] : null;
  const lastSix = balls.slice(-6);
  const isLive = status === 'Live' && (match?.status || 'live').toLowerCase() === 'live';

  if (!match && status === 'API offline') {
    return (
      <section className="card espn-board" id="scoreboard" aria-label="Live scoreboard">
        <div className="empty-state">
          Unable to reach the Krikbuzz Live API. Make sure the backend server is running and refresh.
        </div>
      </section>
    );
  }

  if (!match) {
    return (
      <section className="card espn-board" id="scoreboard" aria-label="Loading scoreboard">
        <div className="espn-topbar">
          <div className="skeleton" style={{ width: 210, height: 22 }} />
          <div className="skeleton" style={{ width: 110, height: 26 }} />
        </div>
        <div className="espn-center">
          <div className="skeleton" style={{ width: '100%', height: 96 }} />
        </div>
        <div className="espn-telemetry">
          <div className="skeleton" style={{ width: '100%', height: 76 }} />
          <div className="skeleton" style={{ width: '100%', height: 76 }} />
        </div>
      </section>
    );
  }

  return (
    <section className="card espn-board" id="scoreboard" aria-label="Featured live match scoreboard">
      {/* Broadcast Header Strip */}
      <div className="espn-topbar">
        <div className="espn-match-tag">
          <span className="espn-series">Matchday</span>
          <span className="espn-sep" aria-hidden="true">·</span>
          <span>Innings {match.innings ?? 1}</span>
          <span className="espn-sep" aria-hidden="true">·</span>
          <span style={{ textTransform: 'capitalize' }}>{match.status || 'live'}</span>
        </div>

        <div className="espn-topbar-right">
          <div className={`espn-live-badge ${isLive ? 'is-live' : ''}`}>
            <span className="espn-live-dot" aria-hidden="true" />
            <span>{isLive ? 'LIVE' : status.toUpperCase()}</span>
          </div>
          {user?.role === 'admin' && (
            <button type="button" className="btn-secondary espn-sim-btn" onClick={onSimulate}>
              Simulate ball
            </button>
          )}
        </div>
      </div>

      {/* Main Broadcast Score Row */}
      <div className="espn-center">
        <div className="espn-team-block is-batting">
          <TeamLogo name={match.homeTeam} variant="home" />
          <div className="espn-team-info">
            <div className="espn-team-name-row">
              <strong>{match.homeTeam || 'Home'}</strong>
              <span className="espn-bat-tag">BATTING</span>
            </div>
            <div className="espn-score-line">
              <span className="espn-runs">
                {match.runs ?? '—'}
                <span className="espn-wkts">/{match.wickets ?? '—'}</span>
              </span>
              <span className="espn-overs">({match.overs || '0.0'} ov)</span>
            </div>
          </div>
        </div>

        <div className="espn-mid-stats" aria-label="Run rate and overs">
          <div className="espn-metric">
            <span>CRR</span>
            <strong>{match.runRate || '0.00'}</strong>
          </div>
          <div className="espn-metric">
            <span>OVERS</span>
            <strong>{match.overs || '0.0'}</strong>
          </div>
          <div className="espn-metric">
            <span>INNINGS</span>
            <strong>#{match.innings ?? 1}</strong>
          </div>
        </div>

        <div className="espn-team-block is-bowling">
          <div className="espn-team-info right">
            <div className="espn-team-name-row right">
              <span className="espn-bowl-tag">BOWLING</span>
              <strong>{match.awayTeam || 'Away'}</strong>
            </div>
            <span className="espn-away-sub">Fielding · Innings {match.innings ?? 1}</span>
          </div>
          <TeamLogo name={match.awayTeam} variant="away" />
        </div>
      </div>

      {/* Telemetry Row: Batsman/Bowler + Last 6 Deliveries */}
      <div className="espn-telemetry">
        <div className="espn-panel">
          <div className="espn-panel-head">
            <span>On the crease</span>
            {latest && <span className="espn-ball-ref">Ball {latest.over + 1}.{latest.ball}</span>}
          </div>
          <div className="espn-matchup-grid">
            <div className="espn-player">
              <span className="espn-role">Batter</span>
              <strong>{latest?.batsman || 'Waiting for first ball'}</strong>
            </div>
            <div className="espn-player">
              <span className="espn-role">Bowler</span>
              <strong>{latest?.bowler || 'Waiting for first ball'}</strong>
            </div>
          </div>
        </div>

        <div className="espn-panel">
          <div className="espn-panel-head">
            <span>Recent deliveries</span>
            <span className="espn-ball-ref">Last {lastSix.length}</span>
          </div>
          <div className="espn-last6">
            {Array.from({ length: 6 }).map((_, idx) => {
              const b = lastSix[idx];
              if (!b) {
                return (
                  <div key={`empty-${idx}`} className="espn-ball-slot empty" aria-hidden="true">
                    <span className="espn-ball-pill empty">·</span>
                    <small>—</small>
                  </div>
                );
              }
              return (
                <div
                  key={b.seq}
                  className="espn-ball-slot"
                  title={`Ball ${b.over + 1}.${b.ball}: ${outcomeText(b)}`}
                >
                  <span className={`espn-ball-pill ${ballBadgeClass(b)}`}>
                    {ballLabel(b)}
                  </span>
                  <small>{b.over + 1}.{b.ball}</small>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Broadcast Ticker */}
      <div className="espn-ticker">
        <span className={`espn-ticker-pill ${latest ? ballBadgeClass(latest) : ''}`}>
          {outcomeText(latest)}
        </span>
        <p className="espn-ticker-text">
          {latest
            ? latest.commentary || `${latest.batsman} vs ${latest.bowler} · #${latest.seq}`
            : 'Match simulator is warming up…'}
        </p>
        {latest && <span className="espn-ticker-seq">#{latest.seq}</span>}
      </div>
    </section>
  );
}
