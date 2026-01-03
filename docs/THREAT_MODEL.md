# 🎯 Threat Model - SecureVault

## Threat Actors

| Actor | Motivation | Capability | Likelihood |
|-------|-----------|------------|------------|
| Script Kiddie | Fun, reputation | Low | High |
| Cybercriminal | Financial gain | Medium | Medium |
| Insider Threat | Revenge, money | High (access) | Low |
| Nation State | Espionage | Very High | Very Low |

## Assets

| Asset | Sensitivity | Impact if Compromised |
|-------|-------------|----------------------|
| User passwords (vault) | Critical | Complete breach |
| Master password hashes | Critical | Account takeover |
| JWT secrets | High | Session hijacking |
| User emails | Medium | Privacy violation |

## Attack Vectors & Mitigations

### 1. Credential Stuffing
- **Vector**: Automated login with breached credentials
- **Control**: Rate limiting, account lockout, breach detection

### 2. Brute Force
- **Vector**: Password guessing
- **Control**: Argon2id (slow), rate limiting, lockout

### 3. Session Hijacking
- **Vector**: Token theft via XSS
- **Control**: HttpOnly cookies, short expiry, CSP

### 4. SQL Injection
- **Vector**: Malicious SQL queries
- **Control**: Parameterized queries, ORM

### 5. XSS
- **Vector**: Malicious scripts
- **Control**: CSP, input sanitization, React escaping

### 6. CSRF
- **Vector**: Forged requests
- **Control**: SameSite cookies, CSRF tokens

### 7. Database Breach
- **Vector**: Direct database access
- **Control**: Client-side encryption, server encryption

### 8. Man-in-the-Middle
- **Vector**: Network interception
- **Control**: TLS 1.3, HSTS, certificate validation

## STRIDE Analysis

| Threat | Example | Mitigation |
|--------|---------|------------|
| **S**poofing | Fake login | Strong auth, 2FA |
| **T**ampering | Modify passwords | Integrity checks, HMAC |
| **R**epudiation | Deny actions | Audit logging |
| **I**nformation Disclosure | Data leak | Encryption layers |
| **D**enial of Service | Flood requests | Rate limiting, CDN |
| **E**levation of Privilege | Admin access | RBAC, least privilege |

## Risk Matrix

```
IMPACT
High   | Medium | High   | Critical |
Medium | Low    | Medium | High     |
Low    | Low    | Low    | Medium   |
       ---------------------
         Low     Med     High
                LIKELIHOOD
```
