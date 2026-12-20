# Haftsoo

Static Persian (RTL) website for the Haftsoo educational platform, served by nginx in Docker, with Caddy in front for HTTPS at https://haftsoo.com. See `README.md` for the structure.

## Working on the site
- Hand-written pages: `general/*.html`, `courses/index.html`. Styles and scripts: `assets/`.
- Product pages (`courses/<slug>.html`) are generated. Edit `content/products/<slug>.json`, then run `python3 tools/build_products.py`, and commit both the JSON and the generated HTML. Do not hand-edit generated pages.
- Navigation is duplicated in the hand-written pages and in `tools/site_shell.py`. Change both together.
- Run locally with `docker compose up --build web`, then open http://localhost:8080. (Leave out `caddy` locally: it would try to get real certificates for haftsoo.com.)

## Git
- Default branch is `main`, pushed to `https://github.com/saeide-tohidi/haftsoo.git`.
- Commit or push only when the user asks.

## Secrets
- `serverdata.txt` holds the production server's SSH credentials. It is git-ignored. Never print, copy, modify or commit it, and never write the server IP or password into any file.

## Deploying
Use the `deploy` skill (`.claude/skills/deploy/SKILL.md`) for anything involving the production server: setup, deploy, verify, rollback. It delegates to three agents:
- `deployment-auditor`: read-only checks before deploying
- `server-setup`: installs Docker and Compose v2 when missing
- `deployment-verifier`: post-deploy checks

The first deployment, and any change to ports, services or the server itself, needs the user's approval. Never use `docker compose down -v`, prune volumes, reset the server checkout, or touch the firewall or SSH configuration without explicit approval.
