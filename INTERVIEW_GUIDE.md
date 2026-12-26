# Krikbuzz Live — Interview Guide

## Explain the project
“Krikbuzz Live is a cricket match centre where fans can follow a live scoreboard, see every delivery, make next-over predictions, chat and ask questions about the match. I built the live feed around stored sequence numbers so reconnecting fans can recover missed deliveries.”

## Why WebSockets?
HTTP is request and response. A WebSocket stays connected so the server can push a ball event as soon as it is ready, without the browser repeatedly polling.

## How does reconnect work?
Every delivery has an increasing sequence number. The browser remembers its latest sequence and sends it on reconnect. The server queries all later deliveries in ascending order. The browser ignores duplicate sequence numbers.

## Why save before broadcasting?
If the server broadcasts first and the database write fails, users can see a delivery that cannot be replayed later. Persisting first makes the database the durable source of truth.

## How is AI kept grounded?
The backend calculates facts from stored match data. The model can help phrase an answer, but it must not create missing statistics. If data cannot answer a question, the API says so.

## What changes at 100,000 fans?
Multiple socket instances behind a load balancer, Redis Pub/Sub for cross-instance events, caching, a durable AI queue, backpressure and measured load tests.

## Be honest about limitations
The simulator is demo data, not a live official cricket feed. Production moderation, Redis multi-instance fan-out, deployment hardening and a 50-client latency test need to be configured and verified before claiming production readiness.
