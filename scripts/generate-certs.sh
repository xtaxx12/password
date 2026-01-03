#!/bin/bash
# ===========================================
# Generate Self-Signed SSL Certificates
# For local HTTPS development
# ===========================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
SSL_DIR="$PROJECT_ROOT/ssl"

echo "🔐 Generating self-signed SSL certificates..."

# Create SSL directory
mkdir -p "$SSL_DIR"

# Generate CA key and certificate
openssl genrsa -out "$SSL_DIR/ca.key" 4096

openssl req -x509 -new -nodes \
    -key "$SSL_DIR/ca.key" \
    -sha256 -days 365 \
    -out "$SSL_DIR/ca.crt" \
    -subj "/C=US/ST=State/L=City/O=SecureVault Dev/CN=SecureVault CA"

# Generate server key
openssl genrsa -out "$SSL_DIR/server.key" 2048

# Create certificate signing request
openssl req -new \
    -key "$SSL_DIR/server.key" \
    -out "$SSL_DIR/server.csr" \
    -subj "/C=US/ST=State/L=City/O=SecureVault/CN=localhost"

# Create extensions file for SAN
cat > "$SSL_DIR/server.ext" << EOF
authorityKeyIdentifier=keyid,issuer
basicConstraints=CA:FALSE
keyUsage = digitalSignature, nonRepudiation, keyEncipherment, dataEncipherment
subjectAltName = @alt_names

[alt_names]
DNS.1 = localhost
DNS.2 = *.localhost
IP.1 = 127.0.0.1
IP.2 = ::1
EOF

# Sign the certificate
openssl x509 -req \
    -in "$SSL_DIR/server.csr" \
    -CA "$SSL_DIR/ca.crt" \
    -CAkey "$SSL_DIR/ca.key" \
    -CAcreateserial \
    -out "$SSL_DIR/server.crt" \
    -days 365 \
    -sha256 \
    -extfile "$SSL_DIR/server.ext"

# Set permissions
chmod 600 "$SSL_DIR"/*.key
chmod 644 "$SSL_DIR"/*.crt

# Cleanup
rm -f "$SSL_DIR/server.csr" "$SSL_DIR/server.ext" "$SSL_DIR/ca.srl"

echo ""
echo "✅ SSL certificates generated successfully!"
echo ""
echo "Files created:"
echo "  - $SSL_DIR/ca.crt      (CA certificate)"
echo "  - $SSL_DIR/ca.key      (CA private key)"
echo "  - $SSL_DIR/server.crt  (Server certificate)"
echo "  - $SSL_DIR/server.key  (Server private key)"
echo ""
echo "📋 To trust the CA certificate on your system:"
echo ""
echo "  macOS:"
echo "    sudo security add-trusted-cert -d -r trustRoot -k /Library/Keychains/System.keychain $SSL_DIR/ca.crt"
echo ""
echo "  Windows (PowerShell as Admin):"
echo "    Import-Certificate -FilePath $SSL_DIR/ca.crt -CertStoreLocation Cert:\\LocalMachine\\Root"
echo ""
echo "  Linux:"
echo "    sudo cp $SSL_DIR/ca.crt /usr/local/share/ca-certificates/"
echo "    sudo update-ca-certificates"
echo ""
