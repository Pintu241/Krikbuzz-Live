function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase() || '?';
}

export default function LeaderboardCard({ leaderboard, loading, user }) {
  const topThree = leaderboard.slice(0, 3);
  const rest = leaderboard.slice(3, 10);
  const myEntry = user
    ? leaderboard.find((e) => e.name === user.name)
    : null;

  return (
    <section className="card" id="leaderboard" aria-label="Fan leaderboard">
      <div className="card-header">
        <div>
          <span className="card-kicker">Fan Leaderboard</span>
          <h2 className="card-title">Top Predictors</h2>
        </div>
        {myEntry && (
          <span className="my-rank-pill">
            Your Rank #{myEntry.rank} · {myEntry.points} pts
          </span>
        )}
      </div>

      {loading && leaderboard.length === 0 ? (
        <div className="leader-list">
          {[1, 2, 3].map((n) => (
            <div key={n} className="skeleton" style={{ height: 54 }} />
          ))}
        </div>
      ) : leaderboard.length === 0 ? (
        <div className="empty-state">
          No scored predictions yet. Be the first to claim #1!
        </div>
      ) : (
        <>
          <div className="podium-grid">
            {topThree.map((entry) => {
              const isMe = user && entry.name === user.name;
              return (
                <div
                  key={entry.rank}
                  className={`podium-card rank-${entry.rank} ${isMe ? 'is-me' : ''}`}
                >
                  <div className="podium-top">
                    <span className={`rank-badge top-${entry.rank}`}>
                      #{entry.rank}
                    </span>
                    <span className="avatar-sm" aria-hidden="true">
                      {initials(entry.name)}
                    </span>
                  </div>
                  <strong className="podium-name" title={entry.name}>
                    {entry.name}
                  </strong>
                  <div className="podium-pts">{entry.points} pts</div>
                  <div className="podium-meta">
                    {entry.correct} exact · {entry.predictions} calls
                  </div>
                </div>
              );
            })}
          </div>

          {rest.length > 0 && (
            <div className="leader-list" style={{ marginTop: 12 }}>
              {rest.map((entry) => {
                const isMe = user && entry.name === user.name;
                return (
                  <div
                    className={`leader-row ${isMe ? 'is-me' : ''}`}
                    key={entry.rank}
                  >
                    <span className="rank-badge">#{entry.rank}</span>
                    <span className="avatar-sm" aria-hidden="true">
                      {initials(entry.name)}
                    </span>
                    <div className="leader-info">
                      <strong>{entry.name}</strong>
                      <span>
                        {entry.correct} exact · {entry.predictions} calls
                      </span>
                    </div>
                    <span className="leader-pts">{entry.points} pts</span>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
