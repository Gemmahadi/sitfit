#!/bin/bash
# Deploy SitFit to Contabo: Node app -> /opt/sitfit (systemd, port 8930),
# nginx location /sitfit/ on gemmaworks.web.id -> proxy to Node.
# Safe: only ADDS a location block; never touches existing locations.
# Run from the work dir.
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
SSH="ssh -o BatchMode=yes -o ConnectTimeout=10 -o UserKnownHostsFile=/home/hatch/.ssh/known_hosts -i /home/hatch/.ssh/id_ed25519 root@13.140.177.59"
RSYNC="rsync -avz --delete -e \"ssh -o BatchMode=yes -o ConnectTimeout=10 -o UserKnownHostsFile=/home/hatch/.ssh/known_hosts -i /home/hatch/.ssh/id_ed25519\""

echo "== rsync app to /opt/sitfit =="
eval $RSYNC "$DIR/server.js" root@13.140.177.59:/opt/sitfit/
eval $RSYNC --delete "$DIR/public" root@13.140.177.59:/opt/sitfit/

echo "== server setup: .env placeholder, systemd unit =="
$SSH bash -s <<'EOS'
set -e
mkdir -p /opt/sitfit
if [ ! -f /opt/sitfit/.env ]; then
  printf '# SitFit secrets (0600). Add CLOTHSY_API_KEY=<key> when it arrives.\n# Never commit this file.\n' > /opt/sitfit/.env
  chmod 600 /opt/sitfit/.env
fi
cat > /etc/systemd/system/sitfit.service <<'UNIT'
[Unit]
Description=SitFit - seated try-on for wheelchair users (HackTheFashion Global'26)
After=network.target

[Service]
Type=simple
WorkingDirectory=/opt/sitfit
ExecStart=/usr/bin/node /opt/sitfit/server.js
Environment=PORT=8930
EnvironmentFile=-/opt/sitfit/.env
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable sitfit.service >/dev/null
systemctl restart sitfit.service
sleep 1
systemctl is-active sitfit.service
EOS

echo "== nginx: add /sitfit/ location (only if absent) =="
$SSH python3 - <<'PYEOF'
import re
p = '/etc/nginx/sites-enabled/gemmaworks'
s = open(p).read()
if '/sitfit/' in s:
    print('nginx block already present, skipping')
else:
    block = '''    # SitFit - seated try-on (Node on 127.0.0.1:8930).
    location = /sitfit {
        return 301 /sitfit/;
    }
    location /sitfit/ {
        rewrite ^/sitfit(/.*)$ $1 break;
        proxy_pass http://127.0.0.1:8930;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_connect_timeout 10s;
        proxy_read_timeout 180s;
        proxy_send_timeout 180s;
    }

'''
    # insert before the closing brace of the first (443) server block: the "}\nserver {" boundary
    marker = '}\nserver {'
    assert marker in s, 'vhost boundary not found'
    s = s.replace(marker, block + marker, 1)
    open(p, 'w').write(s)
    print('nginx block inserted')
PYEOF
$SSH 'nginx -t && systemctl reload nginx && echo NGINX_RELOADED'

echo "== live checks =="
sleep 1
curl -s -o /dev/null -w "home        %{http_code}\n" https://gemmaworks.web.id/sitfit/
curl -s https://gemmaworks.web.id/sitfit/api/status; echo
curl -s -o /dev/null -w "garment img %{http_code}\n" https://gemmaworks.web.id/sitfit/assets/garments/g01-jeans.jpg
echo "== deploy done =="
