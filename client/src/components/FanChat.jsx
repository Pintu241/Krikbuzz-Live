import { useEffect, useRef } from 'react';

function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase() || '?';
}

export default function FanChat({ chat, chatText, setChatText, user, onSendChat }) {
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [chat]);

  const recent = chat.slice(-20);

  return (
    <section className="card" id="chat" aria-label="Live fan chat">
      <div className="card-header">
        <div>
          <span className="card-kicker">The Fan Stand</span>
          <h2 className="card-title">Live Match Chat</h2>
        </div>
        <span className="hint-text" style={{ marginTop: 0 }}>
          {chat.length} msgs
        </span>
      </div>

      <div className="chat-stream" ref={listRef} aria-live="polite">
        {recent.length === 0 ? (
          <div className="empty-state">
            The stand is quiet — start the conversation!
          </div>
        ) : (
          recent.map((m, i) => {
            const isMine = user && (String(m.userId) === String(user.id) || m.userName === user.name);
            return (
              <div
                key={m._id || i}
                className={`chat-bubble-row ${isMine ? 'mine' : ''}`}
              >
                <span className="avatar-sm" aria-hidden="true">
                  {initials(m.userName)}
                </span>
                <div className="chat-bubble">
                  <div className="chat-author">{m.userName}</div>
                  <div className="chat-text">{m.text}</div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {user ? (
        <form className="form-row" onSubmit={onSendChat}>
          <input
            className="input"
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
            maxLength={500}
            placeholder="Share your match reaction…"
            aria-label="Chat message"
          />
          <button className="btn-primary" type="submit" disabled={!chatText.trim()}>
            Send
          </button>
        </form>
      ) : (
        <div className="empty-state">
          <a href="#account" style={{ color: 'var(--accent)', fontWeight: 600 }}>
            Log in
          </a>{' '}
          to join the live fan stand.
        </div>
      )}

      <div className="hint-text">5 messages per 10 seconds · Moderated for respect</div>
    </section>
  );
}
