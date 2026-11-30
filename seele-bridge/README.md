# The Hollow — Seele AI bridge

Node.js service connecting the launcher to the Seele Public API. The Seele API key remains server-side; never put it in browser code, expose it through an endpoint, or commit it.

## Railway production configuration

- Root directory: `/seele-bridge`
- Start command: `npm start`
- Health check: `/health`
- Port: `8080`
- Required secret: `SEELE_API_KEY` (set through Railway Variables)
- Required secret before paid jobs: `SEELE_JOB_ACCESS_TOKEN` (not enabled by default)
- The launcher uses the private Railway service reference `SEELE_BRIDGE_URL`; it does not need the Seele key.

## API routes

- `GET /health` — service health and whether the API key variable exists (does not validate or reveal it).
- `GET /api/seele/status` — performs a read-only `GET /v2/api/generation_models` request and reports whether Seele accepts the key, available model count, and model plan tiers.
- `POST /api/seele/jobs` — submits a paid generation job only when a matching `Authorization: Bearer <SEELE_JOB_ACCESS_TOKEN>` is supplied and JSON includes `confirmKoinUse: true`. It also requires `engine: "unreal"` and a prompt.
- `GET /api/seele/jobs/{job_id}` — checks job progress and outputs.

The API uses `https://openapi.seeles.ai/v2/api` and Bearer authentication. Seele's API documentation states that `engine: "unreal"` is available to subscription users only; an API key being present does not prove the account has this entitlement. Jobs can consume Koins. Do not submit a generation job until the project prompt and spending approval are explicit.

## GPU streaming is a separate service

Seele's API creates Unreal project jobs; it is not itself a persistent GPU streaming host. For live browser gameplay, deploy the packaged Unreal 5.5 application and matching Pixel Streaming 2 infrastructure on a dedicated GPU VM/pod. Configure the launcher with:
- `STREAM_PROVIDER`
- `STREAM_SESSION_API_URL`
- `STREAM_SESSION_API_TOKEN`
- `PIXEL_STREAMING_PLAYER_URL`

Railway runs the launcher and broker, not the real-time Unreal GPU renderer. The actual game package and a GPU session allocator are still required.

## Local run

```bash
cd seele-bridge
PORT=8080 SEELE_API_KEY=your_key node server.js
```
