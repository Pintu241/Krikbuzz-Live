import { useEffect, useRef } from 'react';

function indicatorType(b) {
  if (b.wicket) return 'wicket';
  if (b.runs === 6) return 'six';
  if (b.runs === 4) return 'four';
  if (b.runs === 0) return 'dot';
  return 'run';
}

function indicatorLabel(b) {
  if (b.wicket) return 'W';
  if (b.runs === 0) return '•';
  return String(b.runs);
}

function indicatorAria(b) {
  if (b.wicket) return 'Wicket';
  if (b.runs === 0) return 'Dot ball, 0 runs';
  return `${b.runs} run${b.runs === 1 ? '' : 's'}`;
}

export default function CommentaryTimeline({ balls, loading }) {
  const seenSeqsRef = useRef(new Set());
  const newSeqsRef = useRef(new Set());
  const hydratedRef = useRef(false);

  // Mark initial historical batch as seen without animating;
  // only deliveries arriving afterwards via Socket.IO get `.is-new`.
  if (!hydratedRef.current && !loading) {
    for (const b of balls) {
      seenSeqsRef.current.add(b.seq);
    }
    hydratedRef.current = true;
  } else if (hydratedRef.current) {
    for (const b of balls) {
      if (!seenSeqsRef.current.has(b.seq)) {
        seenSeqsRef.current.add(b.seq);
        newSeqsRef.current.add(b.seq);
      }
    }
  }

  useEffect(() => {
    if (newSeqsRef.current.size === 0) return;
    const timer = setTimeout(() => {
      newSeqsRef.current.clear();
    }, 800);
    return () => clearTimeout(timer);
  }, [balls]);

  const ordered = [...balls].reverse();

  return (
    <section className="card" id="commentary" aria-label="Ball-by-ball commentary">
      <div className="card-header">
        <div>
          <span className="card-kicker">Ball By Ball</span>
          <h2 className="card-title">Live Commentary Timeline</h2>
        </div>
        <span className="hint-text" style={{ marginTop: 0 }}>
          {balls.length} {balls.length === 1 ? 'delivery' : 'deliveries'}
        </span>
      </div>

      {loading && balls.length === 0 ? (
        <div className="timeline">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="skeleton" style={{ height: 74 }} />
          ))}
        </div>
      ) : ordered.length === 0 ? (
        <div className="empty-state">
          Waiting for the first delivery from the match feed…
        </div>
      ) : (
        <div className="timeline" aria-live="polite">
          {ordered.map((b, idx) => {
            const type = indicatorType(b);
            const hasExtras = Number(b.extras) > 0 || b.legal === false;
            const isNew = newSeqsRef.current.has(b.seq);

            return (
              <article
                className={`delivery-item ${idx === 0 ? 'is-latest' : ''} ${isNew ? 'is-new' : ''}`}
                key={b.seq}
              >
                <div className="delivery-rail">
                  <div
                    className={`delivery-badge ${type}`}
                    aria-label={indicatorAria(b)}
                  >
                    {indicatorLabel(b)}
                  </div>
                  {idx < ordered.length - 1 && (
                    <span className="delivery-connector" aria-hidden="true" />
                  )}
                </div>

                <div className="delivery-body">
                  <div className="delivery-meta">
                    <span className="delivery-over">
                      Over {b.over + 1} · Ball {b.ball}
                    </span>
                    <span className="delivery-players">
                      {b.batsman} <span className="vs-muted">vs</span> {b.bowler}
                    </span>
                    {hasExtras && (
                      <span className="delivery-extras-pill">
                        EXTRAS {Number(b.extras) > 0 ? `+${b.extras}` : ''}
                      </span>
                    )}
                    {b.commentary && (
                      <span className="delivery-ai-tag" title="Commentary">
                        COMMENTARY
                      </span>
                    )}
                  </div>

                  <p className="delivery-text">
                    {b.commentary ||
                      `${b.batsman} faces ${b.bowler}, ${
                        b.wicket
                          ? 'and is out!'
                          : `${b.runs} run${b.runs === 1 ? '' : 's'}.`
                      }`}
                  </p>
                </div>

                <span className="delivery-seq">#{b.seq}</span>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
