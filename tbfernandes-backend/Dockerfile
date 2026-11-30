# Production image of the API. `docker build -t tbfernandes-backend .`
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig*.json nest-cli.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production TBF_PROFILE=prod
RUN apk add --no-cache poppler-utils libreoffice font-liberation
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY db ./db
COPY package.json ./
USER node
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=12 \
  CMD wget -qO- http://127.0.0.1:8080/actuator/health | grep -q UP || exit 1
CMD ["node", "dist/main.js"]
