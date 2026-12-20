# Troubleshooting

Start with the evidence:
```sh
cd /project/haftsoo
docker compose ps
docker compose logs --tail=200 web
curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:8080/
git log --oneline -1; tail -3 .deploy-history
```

| Symptom | Likely cause | Fix |
|---|---|---|
| SSH: `Permission denied` | Wrong or changed password, or password login disabled | Ask the user to check `serverdata.txt`. Do not retry in a loop (it may trigger lockouts). |
| SSH: `REMOTE HOST IDENTIFICATION HAS CHANGED` | Server reinstalled, or a man-in-the-middle | Stop. Report to the user. Do not edit `known_hosts` yourself. |
| SSH: `path ... too long for Unix domain socket` | `ControlPath` too long | Use a short directory such as `/tmp/<dir>/%C`. |
| `docker: command not found` | First-time setup not done | `server-setup.md` |
| `git merge --ff-only` fails | Server checkout has local commits or edits | Run `git status` and `git log origin/main..HEAD`, then report. Never reset without approval. |
| `git fetch` asks for credentials | Repository made private | Needs a read-only deploy key. Ask the user. |
| Build fails at `COPY` | A directory the Dockerfile copies was renamed or removed | Fix the Dockerfile locally, commit, push, then redeploy. |
| `Bind for 0.0.0.0:8080 failed: port is already allocated` | Another process or container holds 8080 | Find it with `ss -tlnp \| grep 8080` and `docker ps`. Do not stop it without approval. |
| Container restarting, logs show `nginx: [emerg]` | Syntax error in `nginx.conf` | Roll back, fix locally, test with `docker run --rm -v $PWD/nginx.conf:/etc/nginx/conf.d/default.conf:ro nginx:1.27-alpine nginx -t`. |
| `/` returns 404 | `general/index.html` missing from the image | Check the Dockerfile `COPY` lines and the `location = /` block. |
| New page returns 404 | Product HTML not regenerated or not committed | Run `python3 tools/build_products.py` locally, commit, push, redeploy. |
| Works on the server, not from outside | Provider firewall or security group; ports 80/443 not open | Check the hosting panel. ufw is inactive on the server. |
| Browser shows a certificate error, or `caddy` logs show `"level":"error"` with `acme` | DNS not pointing at the server yet, port 80 blocked, or the ArvanCloud proxy intercepting `/.well-known/acme-challenge/` | Check `dig +short haftsoo.com` against the server and `docker compose logs caddy`. Caddy retries on its own with backoff; don't restart it in a loop (Let's Encrypt rate limits). |
| `Bind for 0.0.0.0:80 (or 443) failed` | Another web server on the host | Find it with `ss -tlnp`. Don't stop it without approval. |
| Old content still shown | Browser cache, or the image wasn't rebuilt | Run `docker compose build --no-cache web && docker compose up -d`, then hard-refresh. |
| Disk filling up | Old images from many builds | `docker image prune -f` (safe). Never `system prune -a --volumes`. |
