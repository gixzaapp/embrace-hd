# syntax=docker/dockerfile:1

# Build and run on linux/amd64 — ffmpeg-static / ffprobe ship x64 binaries
# (not ARM). On Apple Silicon: docker build --platform=linux/amd64 …

FROM node:20-bookworm-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json ./
COPY scripts ./scripts
COPY src ./src
RUN npm run build && npm prune --omit=dev

FROM node:20-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8787
ENV DATA_DIR=/data

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates fonts-dejavu-core ffmpeg \
  && rm -rf /var/lib/apt/lists/*

# ffmpeg-static has no drawtext on Linux; captions use the system ffmpeg.
ENV TEXT_FFMPEG_PATH=/usr/bin/ffmpeg

COPY --from=build /app/package.json /app/package-lock.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist

RUN mkdir -p /data && chown -R node:node /data /app
USER node

EXPOSE 8787
VOLUME ["/data"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8787)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "dist/index.js"]
