# Backend FruitCount

Vercel serves the UI and forwards API calls. Render/VPS runs Node plus Python. Browser requests stay on the UI origin; the backend token is sent only by the server.

## Render

Use a Docker Web Service from this repository. The image installs CPU torch2.7.1/torchvision0.22.1, requirements-dino, and the checked-in adapters. At startup bootstrap_models.py downloads seven pinned release artifacts and verifies size/SHA256 before starting Next. Use a persistent disk at /models to retain these across deploys. Disk5GB has room for the roughly0.93GB checkpoint set and reserve.

Select a compute plan with sufficient measured RAM;512MiB is unsuitable for this model set. Only one model request runs at a time per Node worker. Extra requests return429 and Retry-After. CPU inference may take minutes.

Set FRUITCOUNT_BACKEND_TOKEN to a random secret. Leave FRUITCOUNT_BACKEND_URL unset on Render. Set OMP_NUM_THREADS=2 and MKL_NUM_THREADS=2. Set FRUITCOUNT_ALLOW_MODEL_UPLOAD=false; installed models still run. Never expose pickle checkpoint uploads anonymously.

## Vercel

Set FRUITCOUNT_BACKEND_URL to the Render HTTPS origin and the same FRUITCOUNT_BACKEND_TOKEN. Redeploy the matching frontend commit. Do not prefix the token with NEXT_PUBLIC_. Requests without a configured backend return503 rather than attempting local Python on Vercel.

Vercel/proxy upload and execution limits can be lower than the standalone backend limits. For larger images or long CPU requests use the full app hosted directly on Render, or add a separate upload/job system. Do not assume that declaring maxDuration guarantees the account plan supports every timeout.

## Existing VPS, no new hosting subscription

With Docker/Compose installed, run `docker compose -f compose.vps.yaml up --build -d` from a checkout of the tested source. This starts the complete web and backend behind Caddy; the model volume persists across container replacements. Set CADDY_ADDRESS to an owned DNS name pointed at the VPS to enable automatic HTTPS. The default :80 is for initial IP testing only. Allow ports80/443 in the VPS firewall. Do not publish the backend container port directly.

For the full app on one origin, leave FRUITCOUNT_BACKEND_TOKEN empty and rely on the restricted installed-model inference API; uploaded Python/pickle checkpoints stay disabled. To serve only as a private inference backend for Vercel, set a strong token on both services and use the Vercel UI. Do not share the token in chat or commit it.

Inspect logs using `docker compose -f compose.vps.yaml logs --tail100 backend`. Readiness only becomes healthy after verified downloads and Python imports. Existing VPS capacity and CPU RAM still need to be checked before launch. No claim is made that a512MiB free instance supports the model set.

## Checks

GET /api/health checks Python imports and all seven file inventories, returning ready/200 or degraded/503. This is readiness, not seven full inference passes. GET /api/local-models requires backend token when set. POST /api/inference accepts installed modelId and an image; it validates uploads, rejects overload and cleans temporary files after Python exits. Demo account/admin routes are disabled by default; no production authentication is implied.

Run python scripts/test_detector_adapters.py and a production npm run build. scripts/test_backend_http.py tests a local server on3100 with a nonproduction test token, seven CPU requests, unauthorized access, disabled demo auth and overload handling. Check release hashes against model-artifacts.json before deploying. Docker build itself must be verified by the hosting build when local Docker is unavailable.
