FROM node:22-alpine AS build
WORKDIR /app

COPY package.json ./
COPY packages/items-core/package.json ./packages/items-core/
COPY packages/auth-tools/package.json ./packages/auth-tools/
COPY services/items/package.json ./services/items/
RUN npm install -w @auction-market/items-core -w @auction-market/auth-tools -w items

COPY packages/items-core ./packages/items-core
COPY packages/auth-tools ./packages/auth-tools
COPY services/items ./services/items
RUN npm run build -w @auction-market/items-core && npm run build -w @auction-market/auth-tools && npm run build -w items

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY package.json ./
COPY packages/items-core/package.json ./packages/items-core/
COPY packages/auth-tools/package.json ./packages/auth-tools/
COPY services/items/package.json ./services/items/
RUN npm install -w @auction-market/items-core -w @auction-market/auth-tools -w items --omit=dev

COPY --from=build /app/packages/items-core/dist ./packages/items-core/dist
COPY --from=build /app/packages/auth-tools/dist ./packages/auth-tools/dist
COPY --from=build /app/services/items/dist ./services/items/dist

WORKDIR /app/services/items
RUN mkdir -p /data/uploads
EXPOSE 3001
CMD ["npm", "run", "start"]
