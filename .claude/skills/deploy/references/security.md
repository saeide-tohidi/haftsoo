# Security

## Credentials: `serverdata.txt`

- It lives in the project root, is listed in `.gitignore`, and was never committed. Check with `git check-ignore serverdata.txt` before any commit.
- Format: `key:value` lines with the keys `ip`, `password`, `port` and `user`.
- Never print it, `cat` it, copy it, paste its values into commands, docs, agent prompts or commit messages, or send it to any service other than the server's SSH daemon. Never modify it.
- Refer to the server as "the production server", not by IP, in anything that is written down or committed.

### Connecting without exposing the password

`sshpass` is not installed, and passing the password on the command line would expose it in the process list. Instead, use OpenSSH's `SSH_ASKPASS`: a tiny script that reads the password from `serverdata.txt` at the moment ssh asks for it. The script itself contains no secret. Create both helpers in the session scratchpad (not in the repo), with mode `700`:

`askpass.sh`
```sh
#!/bin/sh
awk -F: '$1=="password"{sub(/^[^:]*:/,""); printf "%s", $0}' /ABS/PATH/haftsoo/serverdata.txt
```

`rssh.sh` (usage: `rssh.sh '<remote command>'`, or `rssh.sh 'bash -s' <<'EOF' ... EOF`)
```sh
#!/bin/sh
F=/ABS/PATH/haftsoo/serverdata.txt
get() { awk -F: -v k="$1" '$1==k{sub(/^[^:]*:/,""); print}' "$F" | tr -d '\r'; }
exec env SSH_ASKPASS=/ABS/PATH/askpass.sh SSH_ASKPASS_REQUIRE=force DISPLAY=none \
  ssh -o StrictHostKeyChecking=accept-new \
      -o ControlMaster=auto -o ControlPath=/tmp/<short-dir>/%C -o ControlPersist=15m \
      -o PreferredAuthentications=password,keyboard-interactive -o PubkeyAuthentication=no \
      -o LogLevel=ERROR -p "$(get port)" "$(get user)@$(get ip)" "$@"
```
- `ControlPath` must be short (Unix socket paths are limited to about 104 bytes on macOS). Use a directory with mode `700`.
- `accept-new` pins the host key on first contact. A later host-key mismatch is a hard stop: report it, and never remove the `known_hosts` entry automatically.

## Recommendations (each needs the user's approval)

1. **Switch to SSH key login.** Add a dedicated public key to `/root/.ssh/authorized_keys`, confirm that key login works, then (separately, with approval) set `PasswordAuthentication no`. After that, `serverdata.txt` no longer needs the password. Rotate the current password, since it has been stored in plaintext.
2. **Non-root deploy user.** Create a `deploy` user in the `docker` group and deploy as that user. Note that membership in the `docker` group is effectively root access, so this limits mistakes, not attackers.
3. **Firewall.** ufw is currently inactive. Before enabling it, allow SSH first (`ufw allow 22/tcp`), then the web ports. Remember that Docker-published ports bypass ufw. To restrict a container port, bind it to `127.0.0.1` in Compose and front it with a proxy.
4. **TLS.** The site is served over plain HTTP on port 8080. For production with a domain, serve it on 80/443 with a certificate (for example a Caddy or nginx+certbot container in front of `web`, with `web` bound to `127.0.0.1:8080`). This needs a domain name from the user.
5. **Updates.** `unattended-upgrades` is active. Leave it on. Rebuild the image with `--pull` periodically.
