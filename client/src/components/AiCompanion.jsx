import { useEffect, useRef, useState } from 'react';

const QUICK_PROMPTS = [
  'Who is the top scorer?',
  'What is the current run rate?',
  'How many wickets have fallen?',
  'Summarize the last over.',
  'What is the current match situation?',
];

export default function AiCompanion({
  question,
  setQuestion,
  messages,
  asking,
  onAsk,
}) {
  const [copiedIdx, setCopiedIdx] = useState(null);
  const threadRef = useRef(null);

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [messages, asking]);

  async function handleCopy(text, idx) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx((cur) => (cur === idx ? null : cur)), 1800);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <section className="card ai-card" id="companion" aria-label="AI Match Companion">
      <div className="card-header">
        <div>
          <span className="card-kicker">AI Match Companion</span>
          <h2 className="card-title">Ask the Match</h2>
          <p className="card-subtitle">
            Grounded answers computed strictly from stored scorecard &amp; ball-by-ball data.
          </p>
        </div>
        <span className="ai-grounded-pill">Gemini · Grounded</span>
      </div>

      <div className="ai-chips" aria-label="Suggested questions">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            className="ai-chip"
            onClick={() => onAsk(null, q)}
            disabled={asking}
          >
            {q}
          </button>
        ))}
      </div>

      <div className="ai-thread" ref={threadRef} aria-live="polite">
        {messages.length === 0 && !asking ? (
          <div className="empty-state ai-empty">
            <div className="ai-empty-icon" aria-hidden="true">✦</div>
            <strong>Ask anything about the live match</strong>
            <p>
              Select a suggested question above or type your own. Every answer is verified against
              saved match data.
            </p>
          </div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className={`ai-row ${m.role}`}>
              {m.role === 'bot' && (
                <span className="ai-avatar" aria-hidden="true">
                  AI
                </span>
              )}
              <div className={`ai-bubble ${m.role} ${m.isError ? 'is-error' : ''}`}>
                <div className="ai-bubble-head">
                  <span>{m.role === 'user' ? 'You' : m.isError ? 'Error' : 'Krikbuzz AI'}</span>
                  {m.role === 'bot' && !m.isError && (
                    <button
                      type="button"
                      className="ai-copy-btn"
                      onClick={() => handleCopy(m.text, i)}
                      aria-label="Copy answer"
                    >
                      {copiedIdx === i ? 'Copied ✓' : 'Copy'}
                    </button>
                  )}
                </div>
                <div className="ai-bubble-text">{m.text}</div>
              </div>
            </div>
          ))
        )}

        {asking && (
          <div className="ai-row bot">
            <span className="ai-avatar" aria-hidden="true">
              AI
            </span>
            <div className="ai-bubble bot ai-loading-bubble" aria-label="Generating answer">
              <div className="ai-typing-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <span className="ai-loading-label">Analyzing stored match data…</span>
            </div>
          </div>
        )}
      </div>

      <form className="form-row" onSubmit={(e) => onAsk(e)}>
        <input
          className="input"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about score, run rate, wickets, or top scorer…"
          aria-label="Ask the match"
          disabled={asking}
        />
        <button className="btn-primary" type="submit" disabled={asking || !question.trim()}>
          {asking ? 'Asking…' : 'Ask ↗'}
        </button>
      </form>
    </section>
  );
}
