#!/usr/bin/env bash
# Instala Docker Engine dentro de la distro. Uso (root): configurar-linux.sh <carpeta de certificados en Windows>
set -euo pipefail
OUT="$1"; TLS=/etc/docker/tls
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -yq ca-certificates curl openssl
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
. /etc/os-release
echo "deb [arch=amd64 signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $VERSION_CODENAME stable" > /etc/apt/sources.list.d/docker.list
apt-get update -q
apt-get install -yq docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Solo quien tenga el certificado de cliente puede usar Docker por el puerto
if [ ! -f "$TLS/server.pem" ]; then
  install -m 0700 -d "$TLS"; cd "$TLS"
  openssl req -x509 -newkey rsa:4096 -nodes -days 1825 -subj "/CN=techstore-docker-ca" \
    -addext "keyUsage=critical,keyCertSign,cRLSign" -keyout ca-key.pem -out ca.pem
  openssl req -newkey rsa:4096 -nodes -subj "/CN=localhost" -keyout server-key.pem -out server.csr
  openssl x509 -req -in server.csr -CA ca.pem -CAkey ca-key.pem -CAcreateserial -days 1825 -out server.pem \
    -extfile <(printf 'subjectAltName=DNS:localhost,IP:127.0.0.1\nextendedKeyUsage=serverAuth')
  openssl req -newkey rsa:4096 -nodes -subj "/CN=cliente" -keyout key.pem -out client.csr
  openssl x509 -req -in client.csr -CA ca.pem -CAkey ca-key.pem -CAcreateserial -days 1825 -out cert.pem \
    -extfile <(printf 'extendedKeyUsage=clientAuth')
  rm -f ./*.csr
fi
cp "$TLS/ca.pem" "$TLS/cert.pem" "$TLS/key.pem" "$OUT/"

cat > /etc/docker/daemon.json <<J
{
  "hosts": ["fd://", "tcp://127.0.0.1:2376"],
  "tlsverify": true,
  "tlscacert": "$TLS/ca.pem",
  "tlscert": "$TLS/server.pem",
  "tlskey": "$TLS/server-key.pem",
  "log-driver": "local"
}
J
mkdir -p /etc/systemd/system/docker.service.d
printf '[Service]\nExecStart=\nExecStart=/usr/bin/dockerd --containerd=/run/containerd/containerd.sock\n' > /etc/systemd/system/docker.service.d/override.conf
systemctl daemon-reload
systemctl enable docker
systemctl restart docker
docker version --format 'Docker Engine {{.Server.Version}}'
