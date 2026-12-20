# Docker deployment

## Layout on the server

| Item | Value |
|---|---|
| Checkout | `/project/haftsoo` (a clone of `https://github.com/saeide-tohidi/haftsoo.git`, branch `main`) |
| Compose project | `haftsoo` (the directory name) |
| Services | `web` (image `haftsoo-web`) and `caddy` (`caddy:2-alpine`), both restart `unless-stopped` |
| Ports | `caddy`: 80, 443 (TCP and UDP) public; `web`: `127.0.0.1:8080` only |
| Volumes | `haftsoo_caddy_data` (certificates: never delete), `haftsoo_caddy_config` |
| Database / env file | none |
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
- No database. The only persistent data is Caddy's certificates in `haftsoo_caddy_data`; recreating containers keeps it, and `down -v` would delete it.
- No `healthcheck`. `docker compose ps` only shows `running`, so the verifier relies on `curl`. Optional addition:
  ```yaml
      healthcheck:
        test: ["CMD", "wget", "-qO-", "http://127.0.0.1/"]
        interval: 30s
        timeout: 5s
        retries: 3
  ```
- HTTPS is handled by Caddy (`Caddyfile`). `web` is bound to `127.0.0.1:8080`, so it can't be reached from the internet. Changing `Caddyfile` only needs `docker compose up -d` (it recreates `caddy` when the file changes) or `docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile`.
- On the first HTTPS deploy, Caddy needs ports 80 and 443 reachable from the internet and DNS pointing at the server. Watch `docker compose logs -f caddy` for `certificate obtained successfully`.
- Images: nginx is pinned to `1.27-alpine` and Caddy to `2-alpine`. Pick up security patches periodically with `docker compose build --pull && docker compose pull caddy && docker compose up -d`.

## When the project grows

If a `.env`, database, Redis or worker service is added:
1. Update this file and `SKILL.md` (architecture, inputs, checklist).
2. Create the server's `.env` once, by hand with the user, with mode `600`. Never overwrite it on later deploys; never commit it. Ask the user for every value. Do not invent any.
3. Use named volumes for data. Add a backup step and a migration step (with an approval gate for destructive migrations) to the deploy sequence.
