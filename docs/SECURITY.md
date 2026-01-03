# 🔒 Security Documentation

## Overview

SecureVault implements defense-in-depth security with multiple protection layers.

### Security Principles
1. **Zero Trust** - Never trust, always verify
2. **Defense in Depth** - Multiple security layers
3. **Least Privilege** - Minimal access rights
4. **Fail Secure** - Default to secure state

---

## Cryptographic Decisions

### Password Hashing: Argon2id

**Configuration**:
```javascript
{
  type: argon2id,
  memoryCost: 65536,    // 64 MB
  timeCost: 3,
  parallelism: 4,
  hashLength: 32,
  saltLength: 16
}
```

**Why Argon2id?**
- Memory-hard (resists GPU/ASIC attacks)
- Winner of Password Hashing Competition 2015
- OWASP recommended

### Symmetric Encryption: AES-256-GCM

```javascript
{
  algorithm: 'aes-256-gcm',
  keyLength: 32,
  ivLength: 16,
  tagLength: 16
}
```

**Why AES-GCM?**
- AEAD (Authenticated Encryption)
- Hardware acceleration
- NIST approved

### Client-Side Key Derivation: PBKDF2

```javascript
{
  algorithm: 'SHA-256',
  iterations: 100000,
  keyLength: 256
}
```

---

## Authentication Security

### Password Policy
- Minimum 12 characters
- Uppercase, lowercase, numbers, special chars required
- Checked against common passwords
- Have I Been Pwned integration

### Rate Limiting
- Global: 100 requests/15 min
- Login: 5 attempts/15 min
- Account lockout after 5 failed attempts (30 min)

### JWT Configuration
- Access Token: 15 minutes
- Refresh Token: 7 days (HttpOnly cookie)
- Token rotation on refresh

---

## Known Risks

| Risk | Severity | Mitigation |
|------|----------|------------|
| Client PBKDF2 instead of Argon2 | Medium | High iterations |
| JWT in memory | Medium | Short expiry |

## Responsible Disclosure

Email: security@securevault.example.com
Response: Within 48 hours
