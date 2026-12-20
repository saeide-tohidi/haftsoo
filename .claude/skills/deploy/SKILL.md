---
name: deploy
description: Deploy the Haftsoo site to the production server over SSH with Docker Compose. Use when asked to deploy, redeploy, release, ship to the server, set up the server, roll back, or check what is running in production.
---

# Deploy Haftsoo to production

Deploys a committed, pushed commit of `main` from GitHub to the production server and verifies it. Works for both the first setup and later deployments; it detects which one applies.

## Required inputs

| Input | Where it comes from |
|---|---|
| SSH host, port, user, password | `serverdata.txt` in the project root (git-ignored). Never print, copy or commit it. See `references/security.md` for how to connect without exposing it. |
| Repository | `https://github.com/saeide-tohidi/haftsoo.git` (public; the server clones anonymously) |
| Branch | `main`. Never deploy any other branch unless the user names it explicitly. |
| Deploy directory | `/project/haftsoo` on the server |
| Environment variables | None. The site is static; there is no `.env`. If one appears later, see `references/docker-deployment.md`. |

If `serverdata.txt` is missing or a field is empty, stop and ask. Do not guess values.

## Architecture (verify before relying on it)

- Static HTML/CSS/JS, Persian RTL. No backend, database, Redis, workers or migrations.
- `web`: an `nginx:1.27-alpine` image built from `Dockerfile`. It copies `assets/`, `courses/` and `general/` into the image. Routing is in `nginx.conf`. Published only on `127.0.0.1:8080` (not reachable from the internet).
- `caddy`: `caddy:2-alpine` on ports 80 and 443. It serves https://haftsoo.com by proxying to `web:80`, gets and renews Let's Encrypt certificates automatically, and redirects HTTP→HTTPS and `www`→apex. Config: `Caddyfile`. Certificates live in the named volume `haftsoo_caddy_data`. Never delete it: reissuing many times hits Let's Encrypt rate limits.
- DNS: `haftsoo.com` and `www.haftsoo.com` A records at ArvanCloud point straight at the server (ArvanCloud proxy off). If the proxy is turned on, ArvanCloud must pass `http://…/.well-known/acme-challenge/` through to the server, or renewals fail.
- Product pages (`courses/*.html`) are generated locally by `python3 tools/build_products.py` and committed. The server does not run the build.

At the start of every run, re-read `Dockerfile`, `docker-compose.yml` and `nginx.conf`. If services, volumes, env files or a database have been added, stop and update this skill and its references before deploying.

## Workflow

### 1. Preflight (local, read-only)
1. `git status --short`: the working tree must be clean apart from git-ignored files. Never deploy uncommitted changes.
2. `git fetch origin && git status -sb`: local `main` must equal `origin/main`. If local commits are unpushed, ask the user to push first (or push only if they ask).
3. Record the target commit: `git rev-parse --short origin/main`.
4. If product JSON changed, check that the generated HTML was rebuilt and committed.

### 2. Detect the server state (read-only)
Use the **deployment-auditor** agent, or run the checks in `references/server-setup.md#audit`. Classify the result:
- **No Docker** → first-time setup: follow `references/server-setup.md`, then continue.
- **Docker ready, `/project/haftsoo` missing** → first deployment.
- **`/project/haftsoo` exists** → update. Audit it first: `git status` must be clean, the branch must be `main`, and the remote must be the repository above. If anything differs, stop and report it. Never overwrite it.
- **Anything unexpected** (other containers, something else on ports 80/443/8080, a dirty checkout) → stop and report.

### 3. Approval gate
Before the **first** deployment, and before any deployment that changes ports, services, volumes or the server itself, show the user:
the server (by role, not IP), deploy directory, repository, branch and commit, the Compose services, the env vars needed, migration impact (none today), the existing services that could be affected, and the exact commands. Wait for approval.

A routine update of `main` (same services, same ports) may go ahead without asking again, if the user has asked for a deployment.

### 4. Deploy
Run the commands in `references/docker-deployment.md#deploy`. In short: record the current commit, fast-forward to `origin/main`, `docker compose build`, `docker compose up -d`.

### 5. Verify
Use the **deployment-verifier** agent, or the checklist below. If verification fails, go to Failure handling.

## Verification checklist
- [ ] `docker compose ps`: `web` and `caddy` are `running`
- [ ] `docker compose logs --tail=50 web caddy` shows no errors (Caddy certificate errors show as `"level":"error"`)
- [ ] On the server, `curl -fsS -o /dev/null -w '%{http_code}' http://localhost:8080/` returns `200`
- [ ] `/courses/`, `/general/about`, `/courses/ai-roadmap` and `/assets/css/site.css` return `200`
- [ ] `/index.html` returns `301` to `/`
- [ ] From the local machine: `https://haftsoo.com/` returns `200` with a valid certificate (no `-k`); `http://haftsoo.com/` returns `308` to https; `https://www.haftsoo.com/` returns `301` to `https://haftsoo.com/`
- [ ] From the local machine, `http://<server>:8080/` is **not** reachable
- [ ] The deployed commit on the server (`git rev-parse --short HEAD`) equals the target commit

## Safety rules
- Never run `docker compose down -v`, `docker volume rm` (especially `haftsoo_caddy_data`, which holds the certificates), `docker system prune -a`, or `git reset --hard`/`git clean` on the server.
- Never pull from a branch other than `main` unless the user names it; use `git merge --ff-only`, never a merge commit or a force.
- Never deploy uncommitted or unpushed local code. The server only ever builds what is on GitHub.
- Never overwrite or recreate an env file, volume or database on the server.
- Never change the firewall (ufw/iptables), the SSH configuration, or other services, and never reboot, without explicit approval.
- Do not send real emails, SMS, payments or notifications while verifying.
- If anything is unexpected or destructive, stop and report it.

## Failure handling
1. Collect evidence: `docker compose ps`, `docker compose logs --tail=200 web`, and the `curl` status codes.
2. Diagnose with `references/troubleshooting.md`.
3. If the site is down and the cause isn't an obvious one-line fix, roll back (below), then report.
4. Never "fix" a failure by deleting volumes, pruning, or force-resetting.

## Rollback
The previous commit is recorded in `/project/haftsoo/.deploy-history` (one line per deploy: `timestamp previous_commit -> new_commit`).
```sh
cd /project/haftsoo
PREV=$(tail -1 .deploy-history | awk '{print $2}')
git checkout --detach "$PREV"
docker compose build && docker compose up -d
```
Then run the verification checklist. The checkout is now detached; the next normal deploy returns it to `main` (`git checkout main` comes before the fast-forward). Tell the user that production is pinned to `$PREV` until then.

## References
- `references/server-setup.md`: audit and prerequisite installation (Docker, Compose v2)
- `references/docker-deployment.md`: exact deploy commands, Compose review, adding env vars or services
- `references/security.md`: credential handling, SSH, firewall and TLS recommendations
- `references/troubleshooting.md`: common failures and fixes
