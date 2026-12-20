# Server setup

Target: Ubuntu 24.04 LTS (the audit found 2 vCPU, 3.7 GiB RAM, 38 GB disk, no swap, login as root). Re-check the OS before using these commands; on another distribution, use Docker's official instructions for that distribution.

## Audit

Read-only. Safe to run at any time.

```sh
. /etc/os-release; echo "$PRETTY_NAME"; nproc; free -h; df -h /
docker --version; docker compose version          # missing => first-time setup
docker ps -a --format '{{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}'
ss -tlnp                                           # are 80/443/8080 taken by something else?
ufw status; ls -la / /opt /srv
cd /project/haftsoo 2>/dev/null && git status -sb && git remote -v && git log --oneline -3
[ -f /var/run/reboot-required ] && echo REBOOT_REQUIRED
```

Do not print environment variables, `.env` files or `docker inspect` output that may contain secrets.

## Install prerequisites (Ubuntu)

Only install what is missing. Every step is idempotent. Do not run `apt upgrade` and do not reboot without approval.

Git, curl and ca-certificates come with Ubuntu 24.04. Check them; install any that are missing:
```sh
apt-get update
apt-get install -y ca-certificates curl git
```

Docker Engine and the Compose v2 plugin, from Docker's official apt repository:
```sh
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  > /etc/apt/sources.list.d/docker.list
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
systemctl enable --now docker
```

Never install the legacy `docker-compose` (v1) binary or the Ubuntu `docker.io` package next to these packages.

## Verify

```sh
docker --version
docker compose version
systemctl is-active docker
docker run --rm hello-world && docker image rm hello-world
```

## Notes
- Docker publishes ports by writing iptables rules directly, so published ports are reachable even if ufw is enabled later. Keep this in mind for firewall planning (see `security.md`).
- The server has no swap. Building this image needs very little memory, so swap isn't required for this project.
