# 🔐 SecureVault - Enterprise Password Manager

<div align="center">

![Security](https://img.shields.io/badge/Security-Enterprise%20Grade-green)
![OWASP](https://img.shields.io/badge/OWASP-Top%2010%20Protected-blue)
![License](https://img.shields.io/badge/License-MIT-yellow)
![Node](https://img.shields.io/badge/Node.js-20%2B-green)
![React](https://img.shields.io/badge/React-18%2B-blue)

**A production-ready, secure-by-design password manager demonstrating enterprise security practices**

[Architecture](#-architecture) • [Security Model](#-security-model) • [Quick Start](#-quick-start) • [API Docs](#-api-documentation)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Architecture](#-architecture)
- [Security Model](#-security-model)
- [Features](#-features)
- [Technology Stack](#-technology-stack)
- [Quick Start](#-quick-start)
- [Configuration](#-configuration)
- [API Documentation](#-api-documentation)
- [DevSecOps Pipeline](#-devsecops-pipeline)
- [Threat Model](#-threat-model)
- [Contributing](#-contributing)

---

## 🎯 Overview

**SecureVault** is an enterprise-grade password manager built with security-first principles. This project demonstrates:

- ✅ **Zero Trust Architecture** - Never trust, always verify
- ✅ **OWASP Top 10 Protection** - Comprehensive vulnerability mitigation
- ✅ **Modern Cryptography** - AES-256-GCM + Argon2id
- ✅ **DevSecOps Integration** - Automated security scanning
- ✅ **Audit Trail** - Complete access logging
- ✅ **Rate Limiting** - Brute force protection

### What Makes This Different?

Unlike basic password managers, SecureVault implements:

1. **Client-side encryption** - Secrets never leave your device unencrypted
2. **Zero-knowledge architecture** - Server cannot decrypt your data
3. **Defense in depth** - Multiple security layers
4. **Comprehensive audit logging** - Every action is tracked
5. **Automated security pipeline** - Vulnerabilities caught before deployment

---

## 🏗 Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              SECUREVAULT ARCHITECTURE                        │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────┐     HTTPS/TLS 1.3      ┌─────────────────────────────────┐ │
│  │             │ ◄──────────────────────►│         NGINX REVERSE PROXY     │ │
│  │   BROWSER   │                         │  • SSL Termination              │ │
│  │   (React)   │                         │  • Rate Limiting (Layer 7)      │ │
│  │             │                         │  • Security Headers             │ │
│  └─────────────┘                         └─────────────────────────────────┘ │
│        │                                              │                      │
│        │ Client-Side                                  │                      │
│        │ Encryption                                   ▼                      │
│        │                                 ┌─────────────────────────────────┐ │
│        │                                 │         API GATEWAY             │ │
│        │                                 │  • JWT Validation               │ │
│        │                                 │  • Request Validation           │ │
│        │                                 │  • Rate Limiting (App Level)    │ │
│        │                                 └─────────────────────────────────┘ │
│        │                                              │                      │
│        ▼                                              ▼                      │
│  ┌─────────────┐                         ┌─────────────────────────────────┐ │
│  │  WEB CRYPTO │                         │      BACKEND API (Node.js)      │ │
│  │     API     │                         │  ┌─────────────────────────────┐│ │
│  │             │                         │  │   Authentication Service    ││ │
│  │ • AES-GCM   │                         │  │   • Argon2id Hashing        ││ │
│  │ • PBKDF2    │                         │  │   • JWT + Refresh Tokens    ││ │
│  │ • Key       │                         │  │   • Session Management      ││ │
│  │   Derivation│                         │  └─────────────────────────────┘│ │
│  └─────────────┘                         │  ┌─────────────────────────────┐│ │
│                                          │  │   Vault Service             ││ │
│                                          │  │   • CRUD Operations         ││ │
│                                          │  │   • Access Control          ││ │
│                                          │  │   • Audit Logging           ││ │
│                                          │  └─────────────────────────────┘│ │
│                                          │  ┌─────────────────────────────┐│ │
│                                          │  │   Crypto Service            ││ │
│                                          │  │   • Server-side encryption  ││ │
│                                          │  │   • Key Management          ││ │
│                                          │  └─────────────────────────────┘│ │
│                                          └─────────────────────────────────┘ │
│                                                       │                      │
│                                                       ▼                      │
│                                          ┌─────────────────────────────────┐ │
│                                          │        DATA LAYER               │ │
│                                          │  ┌───────────┐ ┌─────────────┐  │ │
│                                          │  │PostgreSQL │ │   Redis     │  │ │
│                                          │  │• Users    │ │• Sessions   │  │ │
│                                          │  │• Vaults   │ │• Rate Limit │  │ │
│                                          │  │• Audit    │ │• Cache      │  │ │
│                                          │  └───────────┘ └─────────────┘  │ │
│                                          └─────────────────────────────────┘ │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Security Controls |
|-----------|---------------|-------------------|
| **Frontend (React)** | UI, Client-side encryption | CSP, XSS prevention, HTTPS only |
| **Nginx Proxy** | SSL termination, rate limiting | TLS 1.3, HSTS, security headers |
| **API Gateway** | Request routing, validation | JWT validation, input sanitization |
| **Auth Service** | Authentication, authorization | Argon2id, JWT, refresh tokens |
| **Vault Service** | Password CRUD operations | Access control, encryption |
| **Crypto Service** | Server-side encryption | AES-256-GCM, secure key storage |
| **PostgreSQL** | Persistent storage | Encryption at rest, parameterized queries |
| **Redis** | Session & rate limiting | Encrypted connections, memory isolation |

### Data Flow

```
┌────────────────────────────────────────────────────────────────────────┐
│                         PASSWORD STORAGE FLOW                           │
├────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  1. User enters password     2. Client derives key    3. Encrypt locally│
│  ┌─────────────────┐         ┌─────────────────┐      ┌───────────────┐│
│  │ plaintext_pass  │ ──────► │ PBKDF2(master)  │ ────►│ AES-256-GCM   ││
│  │ "mySecret123"   │         │ = derived_key   │      │ encrypt(data) ││
│  └─────────────────┘         └─────────────────┘      └───────────────┘│
│                                                              │          │
│                                                              ▼          │
│  4. Send encrypted blob      5. Server adds layer    6. Store encrypted│
│  ┌─────────────────┐         ┌─────────────────┐      ┌───────────────┐│
│  │ {encrypted_data}│ ──────► │ Server-side     │ ────►│  PostgreSQL   ││
│  │ + metadata      │  HTTPS  │ AES-256-GCM     │      │  (encrypted)  ││
│  └─────────────────┘         └─────────────────┘      └───────────────┘│
│                                                                         │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 🛡 Security Model

### Encryption Architecture

#### Client-Side (Zero-Knowledge)
```
Master Password → PBKDF2 (100,000 iterations, SHA-256)
                        ↓
              Derived Encryption Key (256-bit)
                        ↓
              AES-256-GCM (each secret encrypted individually)
                        ↓
              Encrypted Blob + IV + Auth Tag → Server
```

#### Server-Side (Defense in Depth)
```
Encrypted Blob from Client
         ↓
Server Encryption Key (from environment/vault)
         ↓
AES-256-GCM (additional layer)
         ↓
PostgreSQL (column-level encryption)
```

### Password Hashing

```
User Password → Argon2id
                  │
                  ├── Memory: 64 MB
                  ├── Iterations: 3
                  ├── Parallelism: 4
                  └── Salt: 16 bytes (random)
                          ↓
                  Hashed Password (stored in DB)
```

### Token Management

| Token Type | Duration | Storage | Rotation |
|------------|----------|---------|----------|
| Access Token | 15 minutes | Memory only | On each request |
| Refresh Token | 7 days | HttpOnly cookie | On access token refresh |
| Session ID | 24 hours | Redis | On activity |

### OWASP Top 10 Mitigations

| Vulnerability | Mitigation | Implementation |
|---------------|------------|----------------|
| **A01: Broken Access Control** | RBAC, JWT validation | Middleware authorization |
| **A02: Cryptographic Failures** | AES-256-GCM, Argon2id | Crypto service |
| **A03: Injection** | Parameterized queries, input validation | Prisma ORM, Zod schemas |
| **A04: Insecure Design** | Threat modeling, security reviews | SECURITY.md, threat model |
| **A05: Security Misconfiguration** | Hardened configs, env validation | Docker, Helmet.js |
| **A06: Vulnerable Components** | Dependabot, Trivy scanning | CI/CD pipeline |
| **A07: Auth Failures** | Rate limiting, strong hashing | Express-rate-limit, Argon2 |
| **A08: Data Integrity Failures** | Signed JWTs, integrity checks | HMAC verification |
| **A09: Logging Failures** | Structured logging, audit trail | Winston, PostgreSQL audit |
| **A10: SSRF** | URL validation, allowlists | Input validation |

---

## ✨ Features

### Authentication
- [x] Secure user registration with email verification
- [x] Login with Argon2id password verification
- [x] JWT access tokens (15 min expiry)
- [x] HttpOnly refresh tokens (7 day expiry)
- [x] Logout with token revocation
- [x] Rate limiting (5 attempts per 15 minutes)
- [x] Account lockout after failed attempts

### Password Management
- [x] Create encrypted credentials
- [x] Read with client-side decryption
- [x] Update existing entries
- [x] Secure deletion with audit trail
- [x] Categories and tags
- [x] Password strength indicator
- [x] Secure password generator

### Security Features
- [x] Zero-knowledge encryption
- [x] Client-side key derivation
- [x] Server-side encryption layer
- [x] Complete audit logging
- [x] Session management
- [x] IP-based rate limiting
- [x] CSRF protection
- [x] XSS prevention
- [x] SQL injection prevention

---

## 🛠 Technology Stack

### Frontend
| Technology | Purpose |
|------------|---------|
| React 18 | UI Framework |
| Vite | Build tool |
| TailwindCSS | Styling |
| Web Crypto API | Client-side encryption |
| Axios | HTTP client |
| React Query | Server state |
| Zod | Validation |

### Backend
| Technology | Purpose |
|------------|---------|
| Node.js 20 | Runtime |
| Express | Web framework |
| Prisma | ORM |
| Argon2 | Password hashing |
| Jose | JWT handling |
| Helmet | Security headers |
| Express-rate-limit | Rate limiting |
| Winston | Logging |
| Zod | Validation |

### Infrastructure
| Technology | Purpose |
|------------|---------|
| PostgreSQL 16 | Primary database |
| Redis 7 | Sessions, rate limiting |
| Nginx | Reverse proxy, SSL |
| Docker | Containerization |
| GitHub Actions | CI/CD |
| Trivy | Vulnerability scanning |

---

## 🚀 Quick Start

### Prerequisites

- Docker & Docker Compose
- Node.js 20+ (for local development)
- OpenSSL (for certificate generation)

### Development Setup

```bash
# Clone repository
git clone https://github.com/yourusername/securevault.git
cd securevault

# Generate self-signed certificates for HTTPS
./scripts/generate-certs.sh

# Copy environment files
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# Start all services
docker-compose up -d

# Access the application
# Frontend: https://localhost:3000
# Backend API: https://localhost:4000
# API Docs: https://localhost:4000/api-docs
```

### Manual Setup (Development)

```bash
# Backend
cd backend
npm install
npm run db:migrate
npm run dev

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

---

## ⚙️ Configuration

### Environment Variables

#### Backend (.env)
```bash
# Application
NODE_ENV=development
PORT=4000
API_VERSION=v1

# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/securevault

# Redis
REDIS_URL=redis://localhost:6379

# Security
JWT_SECRET=<generated-256-bit-key>
JWT_REFRESH_SECRET=<generated-256-bit-key>
ENCRYPTION_KEY=<generated-256-bit-key>
PEPPER=<generated-secret>

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
LOGIN_RATE_LIMIT_MAX=5

# CORS
CORS_ORIGIN=https://localhost:3000

# Logging
LOG_LEVEL=info
```

#### Frontend (.env)
```bash
VITE_API_URL=https://localhost:4000/api/v1
VITE_APP_NAME=SecureVault
```

### Security Configuration

All security settings are centralized in `backend/src/config/security.config.js`:

```javascript
module.exports = {
  password: {
    minLength: 12,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecial: true
  },
  argon2: {
    memoryCost: 65536, // 64 MB
    timeCost: 3,
    parallelism: 4,
    hashLength: 32
  },
  jwt: {
    accessTokenExpiry: '15m',
    refreshTokenExpiry: '7d',
    algorithm: 'HS256'
  },
  encryption: {
    algorithm: 'aes-256-gcm',
    ivLength: 16,
    tagLength: 16,
    keyLength: 32
  },
  rateLimit: {
    windowMs: 15 * 60 * 1000,
    max: 100,
    loginMax: 5
  }
};
```

---

## 📚 API Documentation

### Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register new user |
| POST | `/api/v1/auth/login` | Authenticate user |
| POST | `/api/v1/auth/logout` | Revoke tokens |
| POST | `/api/v1/auth/refresh` | Refresh access token |
| GET | `/api/v1/auth/me` | Get current user |

### Vault Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/vault` | List all entries |
| POST | `/api/v1/vault` | Create new entry |
| GET | `/api/v1/vault/:id` | Get single entry |
| PUT | `/api/v1/vault/:id` | Update entry |
| DELETE | `/api/v1/vault/:id` | Delete entry |

### Request/Response Examples

#### Register User
```bash
POST /api/v1/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123!@#",
  "confirmPassword": "SecurePass123!@#"
}
```

#### Create Vault Entry
```bash
POST /api/v1/vault
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "name": "GitHub",
  "encryptedData": "<base64-encrypted-blob>",
  "iv": "<base64-iv>",
  "category": "development"
}
```

---

## 🔄 DevSecOps Pipeline

### CI/CD Workflow

```yaml
┌─────────────────────────────────────────────────────────────────┐
│                    GITHUB ACTIONS PIPELINE                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐  │
│  │  LINT    │───►│   TEST   │───►│  BUILD   │───►│  SCAN    │  │
│  │          │    │          │    │          │    │          │  │
│  │• ESLint  │    │• Jest    │    │• Docker  │    │• Trivy   │  │
│  │• Prettier│    │• Coverage│    │• Assets  │    │• npm     │  │
│  │• Security│    │• E2E     │    │          │    │  audit   │  │
│  └──────────┘    └──────────┘    └──────────┘    └──────────┘  │
│                                                       │          │
│                                                       ▼          │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                    SECURITY GATE                          │   │
│  │  • Critical vulnerabilities = FAIL                        │   │
│  │  • High vulnerabilities = WARNING                         │   │
│  │  • Secrets detected = IMMEDIATE FAIL                      │   │
│  └──────────────────────────────────────────────────────────┘   │
│                              │                                   │
│                              ▼                                   │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐                  │
│  │  DEPLOY  │───►│  SMOKE   │───►│ MONITOR  │                  │
│  │  STAGING │    │  TESTS   │    │          │                  │
│  └──────────┘    └──────────┘    └──────────┘                  │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Security Checks

| Check | Tool | Failure Condition |
|-------|------|-------------------|
| Dependency Vulnerabilities | npm audit, Trivy | Critical/High |
| Container Vulnerabilities | Trivy | Critical |
| Secret Detection | Gitleaks, GitHub Scanning | Any secret found |
| SAST | Semgrep | High severity |
| Code Quality | ESLint Security Plugin | Security rules violated |
| License Compliance | license-checker | GPL in commercial use |

---

## 🎯 Threat Model

See [THREAT_MODEL.md](./docs/THREAT_MODEL.md) for complete threat analysis.

### Key Threats Mitigated

| Threat | Attack Vector | Control |
|--------|--------------|---------|
| Credential Stuffing | Automated login attempts | Rate limiting, account lockout |
| Session Hijacking | Token theft | HttpOnly cookies, short expiry |
| Data Breach | Database compromise | Client-side encryption, server encryption |
| Man-in-the-Middle | Network interception | TLS 1.3, HSTS, certificate pinning |
| XSS | Malicious scripts | CSP, input sanitization, React escaping |
| SQL Injection | Malicious queries | Parameterized queries, ORM |
| CSRF | Forged requests | SameSite cookies, CSRF tokens |

---

## 📁 Project Structure

```
securevault/
├── .github/
│   └── workflows/
│       ├── ci.yml              # Main CI pipeline
│       ├── security.yml        # Security scanning
│       └── release.yml         # Release automation
├── backend/
│   ├── src/
│   │   ├── config/             # Configuration files
│   │   ├── controllers/        # Request handlers
│   │   ├── middleware/         # Express middleware
│   │   ├── models/             # Database models
│   │   ├── routes/             # API routes
│   │   ├── services/           # Business logic
│   │   ├── utils/              # Utility functions
│   │   └── validators/         # Input validation
│   ├── tests/
│   ├── prisma/
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/         # React components
│   │   ├── hooks/              # Custom hooks
│   │   ├── pages/              # Page components
│   │   ├── services/           # API services
│   │   ├── utils/              # Utility functions
│   │   └── crypto/             # Encryption utilities
│   └── Dockerfile
├── nginx/
│   ├── nginx.conf
│   └── ssl/
├── scripts/
│   ├── generate-certs.sh
│   └── setup.sh
├── docs/
│   ├── SECURITY.md
│   ├── THREAT_MODEL.md
│   └── API.md
├── docker-compose.yml
├── docker-compose.prod.yml
└── README.md
```

---

## 🤝 Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for contribution guidelines.

### Security Vulnerabilities

If you discover a security vulnerability, please send an email to security@securevault.example.com instead of using the issue tracker.

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

<div align="center">

**Built with 🔐 by Joel Rojas**

*Demonstrating enterprise security practices for modern applications*

</div>
