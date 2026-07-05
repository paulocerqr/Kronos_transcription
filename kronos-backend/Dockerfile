FROM node:18-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

FROM node:18-alpine AS runtime

RUN apk add --no-cache ffmpeg

WORKDIR /app
ENV NODE_ENV=production

COPY --chown=node:node --from=build /app/package*.json ./
COPY --chown=node:node --from=build /app/node_modules ./node_modules
COPY --chown=node:node --from=build /app/dist ./dist

RUN mkdir -p uploads logs && chown node:node uploads logs
USER node

EXPOSE 3001
CMD ["node", "dist/server.js"]
