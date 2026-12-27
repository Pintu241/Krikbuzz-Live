Settings
General
Name
A unique name for your Web Service.
Krikbuzz-Live

Edit
Region
Your services in the same region can communicate over a private network.
Oregon (US West)
Instance Type
Instance Type is now Compute Plan. Read the announcement.
See remaining free usage, or learn about free service limits.
Build
Source
The build source for your Web Service
Pintu241 / Krikbuzz-Live

Edit
Branch
The Git branch to build and deploy.
Branch
main

Edit
Root DirectoryOptional
If set, Render runs commands from this directory instead of the repository root. Additionally, code changes outside of this directory do not trigger an auto-deploy. Most commonly used with a monorepo.
server/

Edit
Registry Credential
If your service pulls private Docker images from a registry, specify a credential that can access those images. Manage your credentials in Settings.
No credential

Edit
Dockerfile Path
The path to your service’s Dockerfile, relative to the root directory. Defaults to ./Dockerfile.
server/
./Dockerfile

Edit
Docker Build Context Directory
The path to your service’s Docker build context, relative to the root directory. Defaults to the root directory.
server/
.

Edit
Git Credentials
User providing the credentials to pull the repository.
yaduvanasipintu641@gmail.com (you)
Use My Credentials
Build Filters
Include or ignore specific paths in your repo when determining whether to trigger an auto-deploy. Paths are relative to your repo’s root directory. Learn more.

Edit
Included Paths
Changes that match these paths will trigger a new build.


Add Included Path
Ignored Paths
Changes that match these paths will not trigger a new build.


Add Ignored Path
Deploy
Docker Command
Optionally override your Dockerfile's CMD and ENTRYPOINT instructions with a different command to start your service.

Edit
Pre-Deploy CommandOptional
Render runs this command before the start command. Useful for database migrations and static asset uploads.
server/ $

Edit
Auto-Deploy
By default, Render automatically deploys your service whenever you update its code or configuration. Disable to handle deploys manually. Learn more.
autoDeployTrigger

On Commit

Edit
Deploy Hook
Your private URL to trigger a deploy for this server. Remember to keep this a secret.
••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••



Regenerate hook
Custom Domains
You can point custom domains you own to this service.


Add Custom Domain
Render Subdomain
If enabled, your service remains reachable at its onrender.com subdomain in addition to all custom domains. Disable to serve exclusively from custom domains.


enabled
Your service is reachable at https://krikbuzz-live-rh6t.onrender.com.
PR Previews
Pull Request Previews
Spin up temporary instances to test pull requests opened against the main branch of Pintu241/Krikbuzz-Live. Choose Automatic to preview all PRs, or Manual for only PRs with [render preview] in their title. Pull Request Previews create a new instance for just this service. Use Preview Environments to clone a group of services for every PR.
prPreviewsEnabled

Off

Edit
Networking
Edge Caching
Serve static content at the edge to improve performance and reduce service load. Learn more.
Paid
Edge Caching is only available for paid instances.
Upgrade
Notifications
Service Notifications
Set notifications to receive for your service. This setting will override your workspace's default settings.
notificationsToSend

Use workspace default (Only failure notifications)

Edit
Preview Environment Notifications
Configure notifications for preview environments and service previews.
previewNotificationsEnabled

Use account default (Disabled)

Edit
Health Checks
Health Check Path
Provide an HTTP endpoint path that Render messages periodically to monitor your service. Learn More.

Edit
Maintenance Mode


Paid
Maintenance mode is only available for paid instances.# Krikbuzz Live — Interview Guide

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
