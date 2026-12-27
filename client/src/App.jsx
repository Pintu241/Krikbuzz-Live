import { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import Navbar from './components/Navbar.jsx';
import MobileMatchBar from './components/MobileMatchBar.jsx';
import HeroSection from './components/HeroSection.jsx';
import Scoreboard from './components/Scoreboard.jsx';
import CommentaryTimeline from './components/CommentaryTimeline.jsx';
import AiCompanion from './components/AiCompanion.jsx';
import PredictionCard from './components/PredictionCard.jsx';
import LeaderboardCard from './components/LeaderboardCard.jsx';
import FanChat from './components/FanChat.jsx';
import AuthPanel from './components/AuthPanel.jsx';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const apiUrl = (path) => `${API_BASE}${path}`;

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('krikbuzz-token') || '');
  const [user, setUser] = useState(() =>
    JSON.parse(localStorage.getItem('krikbuzz-user') || 'null')
  );
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminToken, setAdminToken] = useState('');

  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [loadingBalls, setLoadingBalls] = useState(true);
  const [status, setStatus] = useState('Connecting');

  const [question, setQuestion] = useState('');
  const [aiMessages, setAiMessages] = useState([]);
  const [asking, setAsking] = useState(false);

  const [chat, setChat] = useState([]);
  const [chatText, setChatText] = useState('');
  const [leaderboard, setLeaderboard] = useState([]);
  const [loadingBoard, setLoadingBoard] = useState(true);
  const [bucket, setBucket] = useState('6-10');
  const [predicting, setPredicting] = useState(false);
  const [predictFeedback, setPredictFeedback] = useState(null);
  const [notice, setNotice] = useState('');

  const headers = useMemo(
    () => ({
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token]
  );

  const over = match ? Math.floor(match.legalBalls / 6) : 0;

  async function loadBoard() {
    try {
      const r = await fetch(apiUrl('/api/matches/demo/leaderboard'));
      const d = await r.json();
      setLeaderboard(d.leaderboard || []);
    } finally {
      setLoadingBoard(false);
    }
  }

  useEffect(() => {
    let alive = true;
    let replayScoreRefresh = false;
    const since = Number(localStorage.getItem('krikbuzz-last-seq') || 0);

    fetch(apiUrl('/api/matches/demo/score'))
      .then((r) => r.json())
      .then((d) => alive && setMatch(d.match))
      .catch(() => setStatus('API offline'));

    fetch(apiUrl(`/api/matches/demo/balls?since=${since}`))
      .then((r) => r.json())
      .then((d) => alive && setBalls(d.balls || []))
      .finally(() => alive && setLoadingBalls(false));

    fetch(apiUrl('/api/matches/demo/chat'))
      .then((r) => r.json())
      .then((d) => alive && setChat(d.messages || []));

    loadBoard();

    const s = io(API_BASE || undefined, { auth: { matchId: 'demo', since } });

    s.on('connect', () => {
      setStatus('Live');
      s.emit('chat:join', 'demo');
    });

    s.on('disconnect', () => {
      setStatus('Reconnecting');
      replayScoreRefresh = false;
    });

    s.on('ball', (e) => {
      if (e.type !== 'ball') return;
      setBalls((old) => (old.some((b) => b.seq === e.seq) ? old : [...old, e].slice(-100)));
      localStorage.setItem(
        'krikbuzz-last-seq',
        String(Math.max(Number(localStorage.getItem('krikbuzz-last-seq') || 0), e.seq))
      );

      if (e.score) {
        setMatch((m) =>
          m
            ? {
                ...m,
                runs: e.score.runs,
                wickets: e.score.wickets,
                legalBalls: e.score.legalBalls,
                overs: `${Math.floor(e.score.legalBalls / 6)}.${e.score.legalBalls % 6}`,
                runRate: (e.score.runs / (e.score.legalBalls / 6 || 1)).toFixed(2),
              }
            : m
        );
      } else if (!replayScoreRefresh) {
        replayScoreRefresh = true;
        fetch(apiUrl('/api/matches/demo/score'))
          .then((r) => r.json())
          .then((d) => d.match && setMatch(d.match));
      }
    });

    s.on('commentary', (c) => {
      setBalls((old) =>
        old.map((b) => (b.seq === c.seq ? { ...b, commentary: c.commentary } : b))
      );
    });

    s.on('chat:message', (m) => {
      setChat((old) =>
        old.some((x) => String(x._id) === String(m._id)) ? old : [...old, m].slice(-50)
      );
    });

    s.on('leaderboard:update', loadBoard);

    return () => {
      alive = false;
      s.disconnect();
    };
  }, []);

  async function handleAccount(e) {
    e.preventDefault();
    try {
      const r = await fetch(apiUrl(`/api/auth/${mode}`), {
        method: 'POST',
        headers,
        body: JSON.stringify(
          mode === 'signup' ? { name, email, password, adminToken } : { email, password }
        ),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.message);
      setToken(d.token);
      setUser(d.user);
      localStorage.setItem('krikbuzz-token', d.token);
      localStorage.setItem('krikbuzz-user', JSON.stringify(d.user));
      setNotice(`Welcome, ${d.user.name}`);
    } catch (err) {
      setNotice(err.message);
    }
  }

  function handleLogout() {
    setToken('');
    setUser(null);
    localStorage.removeItem('krikbuzz-token');
    localStorage.removeItem('krikbuzz-user');
    setNotice('Signed out.');
  }

  async function handleAsk(e, preset) {
    if (e) e.preventDefault();
    const q = (preset ?? question).trim();
    if (!q || asking) return;
    setAsking(true);
    setQuestion('');
    setAiMessages((old) => [...old, { role: 'user', text: q }]);
    try {
      const r = await fetch(apiUrl('/api/matches/demo/ask'), {
        method: 'POST',
        headers,
        body: JSON.stringify({ question: q }),
      });
      const d = await r.json();
      setAiMessages((old) => [
        ...old,
        {
          role: 'bot',
          text: d.answer || d.message || 'No response received.',
          isError: !r.ok,
        },
      ]);
    } catch {
      setAiMessages((old) => [
        ...old,
        {
          role: 'bot',
          text: 'Could not reach the AI Match Companion right now.',
          isError: true,
        },
      ]);
    } finally {
      setAsking(false);
    }
  }

  async function handlePredict(e) {
    e.preventDefault();
    if (predicting) return;
    setPredicting(true);
    setPredictFeedback(null);
    try {
      const r = await fetch(apiUrl('/api/matches/demo/predictions'), {
        method: 'POST',
        headers,
        body: JSON.stringify({ innings: match?.innings || 1, over, bucket }),
      });
      const d = await r.json();
      const msg = r.ok
        ? `Prediction locked for Over ${over + 1} (${bucket} runs)`
        : d.message || 'Could not save prediction.';
      setPredictFeedback({ ok: r.ok, text: msg, over: over + 1, bucket });
      setNotice(msg);
    } catch {
      const msg = 'Could not reach prediction service.';
      setPredictFeedback({ ok: false, text: msg });
      setNotice(msg);
    } finally {
      setPredicting(false);
    }
  }

  async function handleSendChat(e) {
    e.preventDefault();
    if (!chatText.trim()) return;
    const r = await fetch(apiUrl('/api/matches/demo/chat'), {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: chatText }),
    });
    const d = await r.json();
    if (r.ok) {
      setChat((old) =>
        old.some((x) => String(x._id) === String(d.message._id))
          ? old
          : [...old, d.message].slice(-50)
      );
      setChatText('');
    } else {
      setNotice(d.message);
    }
  }

  async function handleSimulate() {
    const r = await fetch(apiUrl('/api/matches/demo/simulate'), {
      method: 'POST',
      headers,
    });
    const d = await r.json();
    if (!r.ok) setNotice(d.message || 'Could not simulate ball.');
  }

  return (
    <>
      <Navbar status={status} user={user} onLogout={handleLogout} />
      <MobileMatchBar match={match} balls={balls} status={status} />

      <main className="app-container">
        <HeroSection />

        <Scoreboard
          match={match}
          balls={balls}
          status={status}
          user={user}
          onSimulate={handleSimulate}
        />

        <div className="dashboard-grid">
          <div className="stack">
            <CommentaryTimeline balls={balls} loading={loadingBalls} />
            <AiCompanion
              question={question}
              setQuestion={setQuestion}
              messages={aiMessages}
              asking={asking}
              onAsk={handleAsk}
            />
          </div>

          <div className="stack">
            <PredictionCard
              match={match}
              over={over}
              bucket={bucket}
              setBucket={setBucket}
              user={user}
              predicting={predicting}
              feedback={predictFeedback}
              onPredict={handlePredict}
            />
            <LeaderboardCard leaderboard={leaderboard} loading={loadingBoard} user={user} />
            <FanChat
              chat={chat}
              chatText={chatText}
              setChatText={setChatText}
              user={user}
              onSendChat={handleSendChat}
            />
            <AuthPanel
              user={user}
              mode={mode}
              setMode={setMode}
              name={name}
              setName={setName}
              email={email}
              setEmail={setEmail}
              password={password}
              setPassword={setPassword}
              adminToken={adminToken}
              setAdminToken={setAdminToken}
              onSubmit={handleAccount}
              onLogout={handleLogout}
            />
          </div>
        </div>

        <footer className="footer">
          <span>KRIKBUZZ LIVE · REAL-TIME MATCH CENTRE</span>
          <span>BUILT FOR THE LOVE OF CRICKET</span>
        </footer>
      </main>

      {notice && (
        <div className="toast" role="status">
          <span>{notice}</span>
          <button
            type="button"
            className="toast-close"
            onClick={() => setNotice('')}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}
    </>
  );
}
