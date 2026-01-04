# ===========================================
# SecureVault Backend Dockerfile
# Multi-stage build for security and size
# ===========================================

# Stage 1: Build
FROM node:25-alpine AS builder

WORKDIR /app

# Install dependencies first (better caching)
RUN apk add --no-cache openssl
COPY package*.json ./
RUN npm install --omit=dev

# Generate Prisma client
COPY prisma ./prisma
RUN npx prisma generate

# Stage 2: Production
FROM node:25-alpine AS production

# Security: Run as non-root user
RUN apk add --no-cache openssl && \
    addgroup -g 1001 -S nodejs && \
    adduser -S securevault -u 1001

WORKDIR /app

# Copy built dependencies
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./

# Copy application code
COPY --chown=securevault:nodejs src ./src
COPY --chown=securevault:nodejs prisma ./prisma

# Create logs directory
RUN mkdir -p logs && chown securevault:nodejs logs

# Switch to non-root user
USER securevault

# Environment
ENV NODE_ENV=production
ENV PORT=4000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD node -e "require('http').get('http://localhost:4000/health', (r) => process.exit(r.statusCode === 200 ? 0 : 1))"

EXPOSE 4000

CMD ["node", "src/index.js"]
