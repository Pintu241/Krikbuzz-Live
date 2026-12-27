import dotenv from 'dotenv';
import http from 'node:http';
import express from 'express';
import cors from 'cors';
import mongoose, { Schema, model } from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { bucketFor, pointsFor } from './scoring.js';

// Load root .env first (for monorepo dev scripts), then local .env if present
dotenv.config({ path: new URL('../../.env', import.meta.url) });
dotenv.config();

// ── Config & CORS ─────────────────────────────────────────────────────────────

const JWT_SECRET = process.env.JWT_SECRET || 'local-development-secret-change-me';
if (process.env.NODE_ENV === 'production' && JWT_SECRET === 'local-development-secret-change-me') {
  throw new Error('Set a strong JWT_SECRET in production.');
}

const allowedOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const corsOrigin = (
  origin: string | undefined,
  cb: (err: Error | null, allow?: boolean) => void
) => {
  if (!origin || allowedOrigins.length === 0) return cb(null, true);
  if (allowedOrigins.includes(origin)) return cb(null, true);
  if (/^https:\/\/krikbuzz-live[a-z0-9-]*\.vercel\.app$/i.test(origin)) {
    return cb(null, true);
  }
  return cb(null, false);
};

const app = express();
app.use(cors({ origin: corsOrigin }));
app.use(express.json({ limit: '32kb' }));

// ── Database Models ───────────────────────────────────────────────────────────

const ballSchema = new Schema(
  {
    matchId: { type: String, index: true },
    seq: { type: Number, index: true },
    innings: Number,
    over: Number,
    ball: Number,
    runs: Number,
    extras: Number,
    wicket: Boolean,
    legal: Boolean,
    batsman: String,
    bowler: String,
    commentary: String,
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
).index({ matchId: 1, seq: 1 }, { unique: true });

const matchSchema = new Schema(
  {
    _id: String,
    homeTeam: String,
    awayTeam: String,
    runs: Number,
    wickets: Number,
    legalBalls: Number,
    innings: Number,
    nextSeq: Number,
    currentOverRuns: Number,
    status: String,
  },
  { versionKey: false }
);

const userSchema = new Schema({
  name: String,
  email: { type: String, unique: true, lowercase: true, trim: true },
  passwordHash: String,
  role: { type: String, enum: ['fan', 'admin'], default: 'fan' },
  createdAt: { type: Date, default: Date.now },
});

const predictionSchema = new Schema({
  matchId: String,
  userId: String,
  userName: String,
  innings: Number,
  over: Number,
  bucket: { type: String, enum: ['0-5', '6-10', '11+'] },
  points: { type: Number, default: 0 },
  scored: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
}).index({ matchId: 1, userId: 1, innings: 1, over: 1 }, { unique: true });

const chatMessageSchema = new Schema(
  {
    matchId: String,
    userId: String,
    userName: String,
    text: String,
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

const Ball = model('Ball', ballSchema);
const Match = model('Match', matchSchema);
const User = model('User', userSchema);
const Prediction = model('Prediction', predictionSchema);
const ChatMessage = model('ChatMessage', chatMessageSchema);

// ── Auth Middleware ───────────────────────────────────────────────────────────

function auth(req: any, res: any, next: any) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) {
    return res.status(401).json({ message: 'Please log in first.' });
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: 'Session expired. Please log in again.' });
  }
}

function admin(req: any, res: any, next: any) {
  if (req.user?.role === 'admin') return next();
  return res.status(403).json({ message: 'Admin access required.' });
}

// ── Health & Auth Routes ──────────────────────────────────────────────────────

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, password, email } = req.body || {};
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '');
    if (!name?.trim() || !validEmail || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({
        message: 'Enter your name, a valid email and a password of at least 8 characters.',
      });
    }

    const normalized = email.toLowerCase().trim();
    if (await User.findOne({ email: normalized })) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const isAdminInvite =
      process.env.ADMIN_EMAIL &&
      process.env.ADMIN_SIGNUP_TOKEN &&
      normalized === process.env.ADMIN_EMAIL.toLowerCase().trim() &&
      req.body.adminToken === process.env.ADMIN_SIGNUP_TOKEN;

    const user = await User.create({
      name: name.trim().slice(0, 40),
      email: normalized,
      passwordHash: await bcrypt.hash(password, 12),
      role: isAdminInvite ? 'admin' : 'fan',
    });

    const safeUser = {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    return res.status(201).json({
      token: jwt.sign(safeUser, JWT_SECRET, { expiresIn: 604800 }),
      user: safeUser,
    });
  } catch (e: any) {
    return res.status(500).json({
      message: e.code === 11000 ? 'Email already registered.' : 'Could not create account.',
    });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email: String(email || '').toLowerCase().trim() });
  const validPassword =
    user && (await bcrypt.compare(String(password || ''), String(user.passwordHash || '')));

  if (!user || !validPassword) {
    return res.status(401).json({ message: 'Email or password is incorrect.' });
  }

  const safeUser = {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
  };

  res.json({
    token: jwt.sign(safeUser, JWT_SECRET, { expiresIn: 604800 }),
    user: safeUser,
  });
});

// ── Match & Ball Routes ───────────────────────────────────────────────────────

app.get('/api/matches', async (_req, res) => {
  res.json({ matches: await Match.find().lean() });
});

app.get('/api/matches/:id/balls', async (req, res) => {
  const since = Math.max(0, Number(req.query.since || 0));
  if (!Number.isFinite(since)) {
    return res.status(400).json({ message: 'since must be a number.' });
  }

  const balls = await Ball.find({ matchId: req.params.id, seq: { $gt: since } })
    .sort({ seq: 1 })
    .limit(1000)
    .lean();

  res.json({ balls });
});

app.get('/api/matches/:id/score', async (req, res) => {
  const m: any = await Match.findById(req.params.id).lean();
  if (!m) {
    return res.status(404).json({ message: 'Match not found.' });
  }

  res.json({
    match: {
      ...m,
      overs: `${Math.floor(m.legalBalls / 6)}.${m.legalBalls % 6}`,
      runRate: m.legalBalls ? (m.runs / (m.legalBalls / 6)).toFixed(2) : '0.00',
    },
  });
});

// ── Real-Time Socket.IO & Raw WebSocket ───────────────────────────────────────

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: corsOrigin } });
const raw = new WebSocketServer({ noServer: true });
const rawRooms = new Map<string, Set<WebSocket>>();
const room = (id: string) => `match:${id}`;

server.on('upgrade', (req, socket, head) => {
  if (new URL(req.url || '/', 'http://localhost').pathname === '/ws') {
    raw.handleUpgrade(req, socket, head, (ws) => raw.emit('connection', ws, req));
  }
});

function publish(id: string, event: any) {
  const members = io.sockets.adapter.rooms.get(room(id));
  if (members) {
    for (const sid of members) {
      const s: any = io.sockets.sockets.get(sid);
      if (!s) continue;
      if (s.data.replaying) s.data.pending.push(event);
      else s.emit('ball', event);
    }
  }

  for (const ws of rawRooms.get(id) || []) {
    const state: any = (ws as any).__state;
    if (state?.replaying) state.pending.push(event);
    else if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(event));
  }
}

io.on('connection', async (s) => {
  const id = String(s.handshake.auth?.matchId || 'demo');
  const since = Math.max(0, Number(s.handshake.auth?.since || 0));

  s.data.replaying = true;
  s.data.pending = [];
  s.join(room(id));

  try {
    const rows = await Ball.find({ matchId: id, seq: { $gt: since } })
      .sort({ seq: 1 })
      .lean();
    let last = since;
    for (const b of rows) {
      s.emit('ball', { type: 'ball', ...b });
      last = Math.max(last, Number(b.seq));
    }
    for (const e of s.data.pending.sort((a: any, b: any) => a.seq - b.seq)) {
      if (e.seq > last) {
        s.emit('ball', e);
        last = e.seq;
      }
    }
  } finally {
    s.data.replaying = false;
    s.data.pending = [];
  }
});

raw.on('connection', async (ws, req) => {
  const u = new URL(req.url || '/', 'http://localhost');
  const id = u.searchParams.get('matchId') || 'demo';
  const since = Math.max(0, Number(u.searchParams.get('since') || 0));

  const state: any = { replaying: true, pending: [] };
  (ws as any).__state = state;

  if (!rawRooms.has(id)) rawRooms.set(id, new Set());
  rawRooms.get(id)!.add(ws);

  try {
    const rows = await Ball.find({ matchId: id, seq: { $gt: since } })
      .sort({ seq: 1 })
      .lean();
    let last = since;
    for (const b of rows) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'ball', ...b }));
      }
      last = Math.max(last, Number(b.seq));
    }
    for (const e of state.pending.sort((a: any, b: any) => a.seq - b.seq)) {
      if (e.seq > last && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(e));
        last = e.seq;
      }
    }
  } finally {
    state.replaying = false;
    state.pending = [];
  }

  ws.on('close', () => rawRooms.get(id)?.delete(ws));
});

// ── Match Simulator & Gemini Commentary ───────────────────────────────────────

const batters = ['R. Sharma', 'S. Gill', 'V. Kohli', 'S. Iyer', 'KL Rahul', 'H. Pandya'];
const bowlers = ['P. Cummins', 'M. Starc', 'J. Hazlewood', 'A. Zampa'];

async function commentary(b: any, m?: any) {
  if (!process.env.GEMINI_API_KEY) {
    return `${b.batsman} adds ${b.runs} run${b.runs === 1 ? '' : 's'}${b.wicket ? ' — wicket!' : '.'}`;
  }

  try {
    const matchData = JSON.stringify({
      homeTeam: m?.homeTeam,
      awayTeam: m?.awayTeam,
      innings: b.innings,
      status: m?.status,
    });
    const ballData = JSON.stringify({
      over: b.over + 1,
      ball: b.ball,
      batsman: b.batsman,
      bowler: b.bowler,
      runs: b.runs,
      extras: b.extras,
      wicket: b.wicket,
    });
    const scoreData = JSON.stringify(
      b.score || { runs: m?.runs, wickets: m?.wickets, legalBalls: m?.legalBalls }
    );

    const prompt = [
      'You are Krikbuzz AI, a professional cricket commentator.',
      'Generate concise, engaging, natural cricket commentary for the latest delivery.',
      '',
      'MATCH DATA:',
      matchData,
      '',
      'LATEST DELIVERY:',
      ballData,
      '',
      'CURRENT SCORE:',
      scoreData,
      '',
      'INSTRUCTIONS:',
      '1. Describe only what happened in the supplied delivery.',
      '2. Use the correct batsman and bowler names when available.',
      '3. Mention boundaries and wickets with excitement.',
      '4. Never invent player statistics or match events.',
      '5. Keep commentary within 1-2 sentences.',
      '6. Use natural sports-broadcast language.',
      '7. Avoid repeating the same expressions.',
      '8. If data is incomplete, provide a neutral description.',
      '',
      'Return only the commentary text, without markdown.',
    ].join('\n');

    const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY).getGenerativeModel({
      model: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
    });
    const r = await ai.generateContent(prompt);
    return r.response.text().replace(/[*_`#]/g, '').trim().slice(0, 280);
  } catch {
    return `${b.batsman} scores ${b.runs}; the innings moves on.`;
  }
}

async function scorePredictions(id: string, innings: number, over: number, total: number) {
  const actual = bucketFor(total);
  const docs = await Prediction.find({ matchId: id, innings, over, scored: false });

  for (const p of docs) {
    p.points = pointsFor(String(p.bucket) as any, actual);
    p.scored = true;
    await p.save();
  }

  io.to(room(id)).emit('leaderboard:update', { matchId: id, innings, over, actual });
}

let busy = false;

async function simulate(id = 'demo') {
  if (busy) return null;
  busy = true;

  try {
    const m: any = await Match.findById(id);
    if (!m) return null;

    const over = Math.floor(m.legalBalls / 6);
    const ballNo = (m.legalBalls % 6) + 1;
    const roll = Math.random();
    const wicket = roll > 0.94 && m.wickets < 9;
    const runs = wicket
      ? 0
      : roll < 0.18
        ? 0
        : roll < 0.43
          ? 1
          : roll < 0.57
            ? 2
            : roll < 0.65
              ? 3
              : roll < 0.86
                ? 4
                : 6;

    const ballDoc: any = {
      type: 'ball',
      matchId: id,
      seq: m.nextSeq,
      innings: m.innings,
      over,
      ball: ballNo,
      runs,
      extras: 0,
      wicket,
      legal: true,
      batsman: batters[(m.nextSeq - 1) % batters.length],
      bowler: bowlers[over % bowlers.length],
    };

    m.runs += runs;
    if (wicket) m.wickets++;
    m.legalBalls++;
    m.nextSeq++;
    m.currentOverRuns = (m.currentOverRuns || 0) + runs;

    await Ball.create(ballDoc);
    await m.save();

    ballDoc.score = { runs: m.runs, wickets: m.wickets, legalBalls: m.legalBalls };
    publish(id, ballDoc);

    if (m.legalBalls % 6 === 0) {
      await scorePredictions(id, m.innings, over, m.currentOverRuns);
      m.currentOverRuns = 0;
      await m.save();
    }

    void commentary(ballDoc, m).then(async (text) => {
      await Ball.updateOne({ matchId: id, seq: ballDoc.seq }, { $set: { commentary: text } });
      io.to(room(id)).emit('commentary', { seq: ballDoc.seq, commentary: text });
    });

    return ballDoc;
  } finally {
    busy = false;
  }
}

app.post('/api/matches/:id/simulate', auth, admin, async (req: any, res) => {
  const b = await simulate(req.params.id);
  if (!b) return res.status(404).json({ message: 'Match not found.' });
  res.status(202).json({ ball: b });
});

// ── Predictions & Leaderboard ─────────────────────────────────────────────────

app.post('/api/matches/:id/predictions', auth, async (req: any, res) => {
  const { innings, over, bucket: choice } = req.body || {};
  if (!Number.isInteger(innings) || !Number.isInteger(over) || !['0-5', '6-10', '11+'].includes(choice)) {
    return res.status(400).json({ message: 'Choose a valid innings, over and runs bucket.' });
  }

  const m: any = await Match.findById(req.params.id).lean();
  if (!m) return res.status(404).json({ message: 'Match not found.' });

  if (innings !== m.innings || over !== Math.floor(m.legalBalls / 6) || m.legalBalls % 6 !== 0) {
    return res.status(409).json({ message: 'Predictions are locked once the over has started.' });
  }

  try {
    const prediction = await Prediction.create({
      matchId: req.params.id,
      userId: req.user.id,
      userName: req.user.name,
      innings,
      over,
      bucket: choice,
    });
    res.status(201).json({ prediction });
  } catch (e: any) {
    res.status(e.code === 11000 ? 409 : 500).json({
      message: e.code === 11000 ? 'You have already predicted this over.' : 'Could not save prediction.',
    });
  }
});

app.get('/api/matches/:id/leaderboard', async (req, res) => {
  const rows = await Prediction.aggregate([
    { $match: { matchId: req.params.id } },
    {
      $group: {
        _id: '$userId',
        name: { $first: '$userName' },
        points: { $sum: '$points' },
        predictions: { $sum: 1 },
        correct: { $sum: { $cond: [{ $eq: ['$points', 10] }, 1, 0] } },
      },
    },
    { $sort: { points: -1, correct: -1 } },
    { $limit: 50 },
  ]);

  res.json({
    leaderboard: rows.map((x: any, i: number) => ({
      rank: i + 1,
      name: x.name,
      points: x.points,
      predictions: x.predictions,
      correct: x.correct,
    })),
  });
});

// ── Fan Chat & Moderation ─────────────────────────────────────────────────────

const chatTimes = new Map<string, number[]>();
const abusePattern = /\b(fuck|shit|bitch|bastard|asshole|cunt|motherfucker)\b/i;

async function moderate(text: string) {
  if (abusePattern.test(text) || /https?:\/\/|<script|javascript:/i.test(text)) {
    return false;
  }

  if (process.env.GEMINI_API_KEY) {
    try {
      const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY).getGenerativeModel({
        model: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
      });
      const r = await ai.generateContent(
        `Classify this cricket fan chat for harassment, threats, hate or sexual abuse. Reply only ALLOW or BLOCK. Text: ${text}`
      );
      return r.response.text().trim().toUpperCase().startsWith('ALLOW');
    } catch {
      return true;
    }
  }

  return true;
}

app.get('/api/matches/:id/chat', async (req, res) => {
  const rows = await ChatMessage.find({ matchId: req.params.id })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  res.json({ messages: rows.reverse() });
});

app.post('/api/matches/:id/chat', auth, async (req: any, res) => {
  const text = String(req.body?.text || '').trim();
  if (!text || text.length > 500) {
    return res.status(400).json({ message: 'Message must be between 1 and 500 characters.' });
  }

  const now = Date.now();
  const key = `${req.params.id}:${req.user.id}`;
  const recent = (chatTimes.get(key) || []).filter((t) => now - t < 10000);
  if (recent.length >= 5) {
    return res.status(429).json({ message: 'Maximum 5 messages every 10 seconds. Try again shortly.' });
  }

  if (!(await moderate(text))) {
    return res.status(422).json({ message: 'This message was blocked by chat moderation.' });
  }

  recent.push(now);
  chatTimes.set(key, recent);

  const msg = await ChatMessage.create({
    matchId: req.params.id,
    userId: req.user.id,
    userName: req.user.name,
    text,
  });

  io.to(room(req.params.id)).emit('chat:message', msg.toObject());
  res.status(201).json({ message: msg });
});

// ── Grounded Match Q&A ────────────────────────────────────────────────────────

const BATTER_ALIASES: [RegExp, string][] = [
  [/\b(rohit|sharma)\b/, 'R. Sharma'],
  [/\b(shubman|gill)\b/, 'S. Gill'],
  [/\b(virat|kohli|kohali)\b/, 'V. Kohli'],
  [/\b(shreyas|iyer)\b/, 'S. Iyer'],
  [/\b(kl|rahul)\b/, 'KL Rahul'],
  [/\b(hardik|pandya)\b/, 'H. Pandya'],
];

const BOWLER_ALIASES: [RegExp, string][] = [
  [/\b(pat|cummins)\b/, 'P. Cummins'],
  [/\b(mitchell|starc)\b/, 'M. Starc'],
  [/\b(josh|hazlewood)\b/, 'J. Hazlewood'],
  [/\b(adam|zampa)\b/, 'A. Zampa'],
];

app.post('/api/matches/:id/ask', async (req, res) => {
  const q = String(req.body?.question || '').trim().toLowerCase();
  if (!q) return res.status(400).json({ message: 'Ask a question about this match.' });

  const m: any = await Match.findById(req.params.id).lean();
  if (!m) return res.status(404).json({ message: 'Match not found.' });

  const stats: any[] = await Ball.aggregate([
    { $match: { matchId: req.params.id, innings: m.innings } },
    {
      $group: {
        _id: null,
        fours: { $sum: { $cond: [{ $eq: ['$runs', 4] }, 1, 0] } },
        sixes: { $sum: { $cond: [{ $eq: ['$runs', 6] }, 1, 0] } },
      },
    },
  ]);

  const players: any[] = await Ball.aggregate([
    { $match: { matchId: req.params.id, innings: m.innings } },
    {
      $group: {
        _id: '$batsman',
        runs: { $sum: '$runs' },
        balls: { $sum: 1 },
        fours: { $sum: { $cond: [{ $eq: ['$runs', 4] }, 1, 0] } },
        sixes: { $sum: { $cond: [{ $eq: ['$runs', 6] }, 1, 0] } },
      },
    },
    { $sort: { runs: -1 } },
  ]);

  const bowlerStats: any[] = await Ball.aggregate([
    { $match: { matchId: req.params.id, innings: m.innings } },
    {
      $group: {
        _id: '$bowler',
        runs: { $sum: '$runs' },
        balls: { $sum: 1 },
        wickets: { $sum: { $cond: ['$wicket', 1, 0] } },
      },
    },
  ]);

  const matchedBatter = BATTER_ALIASES.find(([re]) => re.test(q))?.[1];
  const matchedBowler = BOWLER_ALIASES.find(([re]) => re.test(q))?.[1];

  let answer =
    'I can answer questions about the stored score, overs, run rate, wickets, fours, sixes, top scorer, player stats and the last over. I do not have enough data for that question.';

  if (matchedBatter) {
    const p = players.find((x) => x._id === matchedBatter);
    answer = p
      ? `${p._id} has scored ${p.runs} runs off ${p.balls} balls (${p.fours} fours, ${p.sixes} sixes).`
      : `There is no stored batting data for ${matchedBatter} yet.`;
  } else if (matchedBowler) {
    const bw = bowlerStats.find((x) => x._id === matchedBowler);
    answer = bw
      ? `${bw._id} has taken ${bw.wickets} wicket${bw.wickets === 1 ? '' : 's'} for ${bw.runs} runs in ${Math.floor(bw.balls / 6)}.${bw.balls % 6} overs.`
      : `There is no stored bowling data for ${matchedBowler} yet.`;
  } else if (/last over|summarize.*over|recent over/.test(q)) {
    const targetOver = m.legalBalls > 0 ? Math.floor((m.legalBalls - 1) / 6) : 0;
    const overBalls = await Ball.find({
      matchId: req.params.id,
      innings: m.innings,
      over: targetOver,
    })
      .sort({ seq: 1 })
      .lean();

    if (overBalls.length) {
      const overRuns = overBalls.reduce((s: number, b: any) => s + Number(b.runs || 0), 0);
      const overWkts = overBalls.filter((b: any) => b.wicket).length;
      answer = `Over ${targetOver + 1} produced ${overRuns} runs and ${overWkts} wicket${overWkts === 1 ? '' : 's'} across ${overBalls.length} deliveries.`;
    } else {
      answer = 'No completed deliveries are stored yet.';
    }
  } else if (/situation|status|summary/.test(q)) {
    const rr = m.legalBalls ? (m.runs / (m.legalBalls / 6)).toFixed(2) : '0.00';
    answer = `${m.homeTeam} are ${m.runs}/${m.wickets} in ${Math.floor(m.legalBalls / 6)}.${m.legalBalls % 6} overs against ${m.awayTeam} at a run rate of ${rr}.`;
  } else if (/top scorer|most runs|highest scorer/.test(q)) {
    answer = players[0]
      ? `${players[0]._id} is the current top scorer with ${players[0].runs} runs.`
      : 'There is not enough batting data to identify a top scorer yet.';
  } else if (/run rate|current rate/.test(q)) {
    answer = `The current run rate is ${m.legalBalls ? (m.runs / (m.legalBalls / 6)).toFixed(2) : '0.00'}.`;
  } else if (/fours|how many.*four/.test(q)) {
    answer = `The innings has ${stats[0]?.fours || 0} fours in stored ball data.`;
  } else if (/sixes|how many.*six/.test(q)) {
    answer = `The innings has ${stats[0]?.sixes || 0} sixes in stored ball data.`;
  } else if (/wicket/.test(q)) {
    answer = `${m.wickets} wickets have fallen in this innings.`;
  } else if (/score|runs|how many run/.test(q)) {
    answer = `${m.homeTeam} have scored ${m.runs}/${m.wickets} in ${Math.floor(m.legalBalls / 6)}.${m.legalBalls % 6} overs.`;
  } else if (/over/.test(q)) {
    answer = `${Math.floor(m.legalBalls / 6)}.${m.legalBalls % 6} overs have been completed.`;
  }

  if (process.env.GEMINI_API_KEY && !answer.startsWith('I can answer')) {
    try {
      const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY).getGenerativeModel({
        model: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
      });
      const result = await ai.generateContent(
        `Rewrite the verified answer as one friendly sentence. Do not add, change or infer any fact, name or number. If unsure, repeat the verified answer exactly. Question: ${q} Verified answer: ${answer}`
      );
      const candidate = result.response.text().trim().slice(0, 240);
      const nums: string[] = Array.from(candidate.match(/\d+(?:\.\d+)?/g) || []);
      const allowed: string[] = Array.from(answer.match(/\d+(?:\.\d+)?/g) || []);
      const hasOnlyGroundedNumbers = nums.every((n) => allowed.includes(n));
      const hasGroundedPlayer =
        !/top scorer|most runs|highest scorer/.test(q) ||
        !players[0] ||
        candidate.includes(String(players[0]._id));

      if (candidate && hasOnlyGroundedNumbers && hasGroundedPlayer) {
        answer = candidate;
      }
    } catch {
      // Keep verified deterministic answer
    }
  }

  res.json({ answer });
});

// ── Startup ───────────────────────────────────────────────────────────────────

async function main() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/krikbuzz');
  await Match.updateOne(
    { _id: 'demo' },
    {
      $setOnInsert: {
        _id: 'demo',
        homeTeam: 'India',
        awayTeam: 'Australia',
        runs: 0,
        wickets: 0,
        legalBalls: 0,
        innings: 1,
        nextSeq: 1,
        currentOverRuns: 0,
        status: 'live',
      },
    },
    { upsert: true }
  );

  server.listen(Number(process.env.PORT || 4000), () => console.log('Krikbuzz API listening'));
  setInterval(
    () => void simulate('demo').catch(console.error),
    Math.max(1000, Number(process.env.SIMULATOR_INTERVAL_MS || 2500))
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
