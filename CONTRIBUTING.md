# Contributing to SecureVault

Thank you for your interest in contributing to SecureVault! This document provides guidelines and information about contributing to this project.

## 🔒 Security First

**Security is our top priority.** All contributions must:

- Follow secure coding practices
- Not introduce new vulnerabilities
- Pass all security scans in the CI/CD pipeline
- Be reviewed by at least one maintainer

## 🐛 Reporting Security Vulnerabilities

**DO NOT** open public issues for security vulnerabilities.

Instead, please email: security@securevault.example.com

Include:
- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if any)

We'll respond within 48 hours.

## 📝 How to Contribute

### 1. Fork the Repository

```bash
git clone https://github.com/yourusername/securevault.git
cd securevault
```

### 2. Create a Branch

```bash
git checkout -b feature/your-feature-name
# or
git checkout -b fix/issue-description
```

### 3. Make Your Changes

- Follow the existing code style
- Write meaningful commit messages
- Add tests for new features
- Update documentation if needed

### 4. Run Tests and Linting

```bash
# Backend
cd backend
npm run lint
npm test

# Frontend
cd frontend
npm run lint
```

### 5. Submit a Pull Request

- Describe your changes clearly
- Reference any related issues
- Ensure CI/CD passes
- Request a review

## 🎨 Code Style

### General

- Use meaningful variable and function names
- Add comments for complex logic
- Keep functions small and focused
- Follow DRY (Don't Repeat Yourself)

### JavaScript/Node.js

- Use ES modules (`import`/`export`)
- Use `async`/`await` for async operations
- Use `const` by default, `let` when needed
- No `var`

### Security Practices

- Never log sensitive data
- Always validate input
- Use parameterized queries
- Follow principle of least privilege

## 📋 Commit Messages

Use conventional commits:

```
type(scope): description

[optional body]

[optional footer]
```

Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation
- `style`: Formatting
- `refactor`: Code refactoring
- `test`: Adding tests
- `chore`: Maintenance

Example:
```
feat(auth): add two-factor authentication

- Implement TOTP support
- Add backup codes generation
- Update user settings UI

Closes #123
```

## 🧪 Testing

- Write unit tests for new functions
- Write integration tests for API endpoints
- Aim for >80% code coverage
- Test edge cases and error conditions

## 📚 Documentation

Update documentation when you:
- Add new features
- Change API endpoints
- Modify configuration options
- Change security behaviors

## ❓ Questions?

- Open a discussion on GitHub
- Contact maintainers

Thank you for contributing! 🙏
