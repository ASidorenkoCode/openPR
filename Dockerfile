FROM node:22-slim AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci
COPY tsconfig.json ./
COPY src/ ./src/
RUN npm run build

FROM node:22-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 make g++ \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev && npm cache clean --force
RUN apt-get purge -y python3 make g++ && apt-get autoremove -y
COPY --from=builder /app/dist ./dist
RUN mkdir -p data
EXPOSE 3000
CMD ["node", "dist/index.js"]
