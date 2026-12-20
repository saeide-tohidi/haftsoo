# Docker deployment

## Layout on the server

| Item | Value |
|---|---|
| Checkout | `/project/haftsoo` (a clone of `https://github.com/saeide-tohidi/haftsoo.git`, branch `main`) |
| Compose project | `haftsoo` (the directory name) |
| Service | `web`, image `haftsoo-web`, restart `unless-stopped` |
| Port | host `8080` → container `80` |
| Volumes / database / env file | none |
| Deploy log | `/project/haftsoo/.deploy-history` (untracked; kept by `git merge --ff-only`) |

## First deployment

Only after the approval gate in `SKILL.md`, and only if `/project/haftsoo` does not exist.

```sh
git clone --branch main https://github.com/saeide-tohidi/haftsoo.git /project/haftsoo
cd /project/haftsoo
echo "$(date -u +%FT%TZ) none -> $(git rev-parse --short HEAD)" >> .deploy-history
docker compose build
docker compose up -d
docker compose ps
```

`.deploy-history` must stay untracked. It is listed in `.gitignore`. If the server's checkout predates that `.gitignore` entry, `git status` shows `?? .deploy-history`; that is expected, and it is the only acceptable untracked file.

## Deploy

For updates, after the checkout audit in `SKILL.md` step 2 has passed.

```sh
cd /project/haftsoo
PREV=$(git rev-parse --short HEAD)
git fetch origin main
git checkout main                       # no-op normally; leaves a detached rollback
git merge --ff-only origin/main         # refuses to run if the server copy has diverged
NEW=$(git rev-parse --short HEAD)
echo "$(date -u +%FT%TZ) $PREV -> $NEW" >> .deploy-history
docker compose build
docker compose up -d                    # recreates only the containers whose image changed
docker compose ps
docker compose logs --tail=50 web
```

If `git merge --ff-only` fails, stop. Someone has changed the server checkout. Report it; do not reset.

The short downtime while nginx restarts (about one second) is acceptable for this site.

Optional cleanup of dangling images from old builds. It never touches volumes or tagged images:
```sh
docker image prune -f
```

## Compose review (production suitability)

Current state, last reviewed 2026-12-20:
- `restart: unless-stopped`: good.
- No volumes and no database. Nothing persistent can be lost by recreating the container.
- No `healthcheck`. `docker compose ps` only shows `running`, so the verifier relies on `curl`. Optional addition:
  ```yaml
      healthcheck:
        test: ["CMD", "wget", "-qO-", "http://127.0.0.1/"]
        interval: 30s
        timeout: 5s
        retries: 3
  ```
- Port 8080 is published on all interfaces, and there is no TLS. For a public site behind a domain, see `security.md` (serve on 80/443 or put a TLS-terminating proxy in front).
- Images: nginx is pinned to `1.27-alpine` (a minor-version tag). Rebuild periodically with `docker compose build --pull` to pick up security patches.

## When the project grows

If a `.env`, database, Redis or worker service is added:
1. Update this file and `SKILL.md` (architecture, inputs, checklist).
2. Create the server's `.env` once, by hand with the user, with mode `600`. Never overwrite it on later deploys; never commit it. Ask the user for every value. Do not invent any.
3. Use named volumes for data. Add a backup step and a migration step (with an approval gate for destructive migrations) to the deploy sequence.
