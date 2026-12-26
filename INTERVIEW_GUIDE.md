# Krikbuzz Live — Interview Guide

## Explain the project in simple words
“Krikbuzz Live is a live cricket match centre. A simulator creates deliveries, the backend saves each ball with a unique sequence number, and WebSockets push the update to fans. Fans can predict the next over, chat and ask questions about the scorecard.”

## How does a reconnecting fan catch up?
“The browser remembers the last sequence it displayed. When it reconnects, it sends that sequence to the server. The server reads every later ball from MongoDB in ascending order and replays it. Events arriving during replay are buffered, then delivered after replay. The client also ignores duplicate sequence numbers.”

## Why persist before broadcasting?
“MongoDB is the durable record. If I broadcast first and the database write fails, users might see a ball that the server cannot replay after a disconnect. Persisting first gives us a reliable source of truth.”

## How are predictions scored?
“Each user can save one bucket for an innings and over. The API rejects picks after that over starts. When six legal balls finish, the backend totals that over and awards 10 points for the exact bucket, 3 for an adjacent bucket and zero otherwise.”

## How do you stop AI inventing stats?
“Ask-the-match does not let the model calculate the score. The backend aggregates the saved ball records and formats the answer. If the question asks for something outside the data we store, it says it cannot answer. Commentary is separate and generated only from the current ball facts.”

## What breaks first at 100,000 fans?
“One process and its memory-bound socket connections. I would run multiple socket instances behind a load balancer, use Redis adapter for cross-instance fan-out, shared rate limiting, a durable replay log, cached score snapshots and an AI queue. Then I would load-test and watch p95/p99 latency.”

## Be transparent
“The live match is simulated demo data, not an official cricket data feed. Redis multi-instance scaling and the required 50-client latency test need a separate deployment and verification.”
