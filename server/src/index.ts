import 'dotenv/config';
import http from 'node:http';
import mongoose from 'mongoose';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { WebSocketServer, WebSocket } from 'ws';
import { Schema, model } from 'mongoose';

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());
const Ball = model('Ball', new Schema({ matchId: String, seq: Number, runs: Number, wicket: Boolean, legal: Boolean, over: Number, ball: Number, innings: Number, createdAt: { type: Date, default: Date.now } }));
const Match = model('Match', new Schema({ _id: String, homeTeam: String, awayTeam: String, runs: Number, wickets: Number, legalBalls: Number, innings: Number, nextSeq: Number }, { versionKey: false }));
app.get('/api/health', (_req,res)=>res.json({status:'ok'}));
app.get('/api/matches', async (_req,res)=>res.json({matches:await Match.find().lean()}));
app.get('/api/matches/:id/balls', async (req,res)=>{const since=Math.max(0,Number(req.query.since||0));res.json({balls:await Ball.find({matchId:req.params.id,seq:{$gt:since}}).sort({seq:1}).limit(500).lean()});});
app.get('/api/matches/:id/score', async (req,res)=>{const match=await Match.findById(req.params.id).lean();if(!match)return res.status(404).json({message:'Match not found'});res.json({match:{...match,overs:Math.floor((match.legalBalls||0)/6)+'.'+((match.legalBalls||0)%6),runRate:match.legalBalls?((match.runs||0)/(match.legalBalls/6)).toFixed(2):'0.00'}});});
const server=http.createServer(app); const io=new Server(server,{cors:{origin:process.env.CLIENT_ORIGIN||'http://localhost:5173'}});
io.on('connection',async socket=>{const id=String(socket.handshake.auth?.matchId||'demo');const since=Number(socket.handshake.auth?.since||0);socket.join('match:'+id);const missed=await Ball.find({matchId:id,seq:{$gt:since}}).sort({seq:1}).lean();for(const ball of missed)socket.emit('ball',{type:'ball',...ball});});
const raw=new WebSocketServer({noServer:true});server.on('upgrade',(req,socket,head)=>{if(new URL(req.url||'','http://localhost').pathname==='/ws')raw.handleUpgrade(req,socket,head,ws=>raw.emit('connection',ws,req));});
raw.on('connection',async(ws,req)=>{const u=new URL(req.url||'','http://localhost');const id=u.searchParams.get('matchId')||'demo';const since=Number(u.searchParams.get('since')||0);const missed=await Ball.find({matchId:id,seq:{$gt:since}}).sort({seq:1}).lean();for(const ball of missed)if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:'ball',...ball}));});
async function simulate(){const m=await Match.findById('demo');if(!m)return;const outcomes=[0,1,1,2,4,6,0];const runs=outcomes[Math.floor(Math.random()*outcomes.length)];const seq=m.nextSeq||1;const over=Math.floor((m.legalBalls||0)/6);const ball=(m.legalBalls||0)%6+1;m.runs=(m.runs||0)+runs;m.legalBalls=(m.legalBalls||0)+1;m.nextSeq=seq+1;await m.save();const event={matchId:'demo',seq,innings:m.innings||1,over,ball,runs,wicket:false,legal:true};await Ball.create(event);io.to('match:demo').emit('ball',{type:'ball',...event,score:{runs:m.runs,wickets:m.wickets,legalBalls:m.legalBalls}});for(const c of raw.clients)if(c.readyState===WebSocket.OPEN)c.send(JSON.stringify({type:'ball',...event,score:{runs:m.runs,wickets:m.wickets,legalBalls:m.legalBalls}}));}
async function main(){await mongoose.connect(process.env.MONGODB_URI||'mongodb://localhost:27017/krikbuzz');await Match.updateOne({_id:'demo'},{$setOnInsert:{_id:'demo',homeTeam:'India',awayTeam:'Australia',runs:0,wickets:0,legalBalls:0,innings:1,nextSeq:1}},{upsert:true});server.listen(Number(process.env.PORT||4000));setInterval(()=>void simulate().catch(console.error),Number(process.env.SIMULATOR_INTERVAL_MS||2500));}
main().catch(err=>{console.error(err);process.exit(1)});
