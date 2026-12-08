FROM node:22-alpine AS build
WORKDIR /app

COPY package.json ./
COPY packages/items-core/package.json ./packages/items-core/
COPY services/items-worker/package.json ./services/items-worker/
RUN npm install -w @auction-market/items-core -w items-worker

COPY packages/items-core ./packages/items-core
COPY services/items-worker ./services/items-worker
RUN npm run build -w @auction-market/items-core && npm run build -w items-worker

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY package.json ./
COPY packages/items-core/package.json ./packages/items-core/
COPY services/items-worker/package.json ./services/items-worker/
RUN npm install -w @auction-market/items-core -w items-worker --omit=dev

COPY --from=build /app/packages/items-core/dist ./packages/items-core/dist
COPY --from=build /app/services/items-worker/dist ./services/items-worker/dist

WORKDIR /app/services/items-worker
RUN mkdir -p /data/uploads
CMD ["npm", "run", "start"]
