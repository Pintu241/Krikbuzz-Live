const BUCKETS = [
  { value: '0-5', label: '0–5', unit: 'runs', hint: 'Tight over' },
  { value: '6-10', label: '6–10', unit: 'runs', hint: 'Balanced' },
  { value: '11+', label: '11+', unit: 'runs', hint: 'Big over' },
];

export default function PredictionCard({
  match,
  over,
  bucket,
  setBucket,
  user,
  predicting,
  feedback,
  onPredict,
}) {
  const legalBalls = match?.legalBalls ?? 0;
  const ballInOver = legalBalls % 6;
  const isOpen = Boolean(match && ballInOver === 0);
  const ballsRemaining = match ? (ballInOver === 0 ? 0 : 6 - ballInOver) : null;

  return (
    <section className="card" id="predict" aria-label="Next-over prediction">
      <div className="card-header">
        <div>
          <span className="card-kicker">Make Your Call</span>
          <h2 className="card-title">Over {over + 1} Prediction</h2>
          <p className="card-subtitle">
            10 pts exact · 3 pts adjacent · Locks once the over starts.
          </p>
        </div>
        <span className={`lock-pill ${isOpen ? 'open' : 'locked'}`}>
          {isOpen
            ? '● Open Now'
            : ballsRemaining !== null
              ? `Locked · ${ballsRemaining}b left`
              : 'Locked'}
        </span>
      </div>

      {user ? (
        <form onSubmit={onPredict}>
          <div className="bucket-grid" role="radiogroup" aria-label="Predicted runs in next over">
            {BUCKETS.map((b) => {
              const selected = bucket === b.value;
              return (
                <button
                  key={b.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`bucket-btn ${selected ? 'active' : ''}`}
                  onClick={() => setBucket(b.value)}
                >
                  <strong className="bucket-val">{b.label}</strong>
                  <span className="bucket-unit">{b.unit}</span>
                  <span className="bucket-hint">{b.hint}</span>
                </button>
              );
            })}
          </div>

          <button
            className="btn-primary"
            type="submit"
            style={{ width: '100%' }}
            disabled={!isOpen || predicting}
          >
            {predicting
              ? 'Locking prediction…'
              : isOpen
                ? `Lock ${bucket} runs for Over ${over + 1}`
                : `Over ${over + 1} in progress · Next opens in ${ballsRemaining ?? '—'} ball${ballsRemaining === 1 ? '' : 's'}`}
          </button>

          {feedback && (
            <div
              className={`predict-feedback ${feedback.ok ? 'is-ok' : 'is-err'}`}
              role="status"
            >
              {feedback.text}
            </div>
          )}
        </form>
      ) : (
        <div className="empty-state">
          <a href="#account" style={{ color: 'var(--accent)', fontWeight: 600 }}>
            Sign in or create an account
          </a>{' '}
          to submit over predictions and climb the leaderboard.
        </div>
      )}
    </section>
  );
}
