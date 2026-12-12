FROM node:22-alpine AS build
WORKDIR /app

COPY package.json ./
COPY packages/auth-tools/package.json ./packages/auth-tools/
COPY services/chat/package.json ./services/chat/
RUN npm install -w @auction-market/auth-tools -w chat

COPY packages/auth-tools ./packages/auth-tools
COPY services/chat ./services/chat
RUN npm run build -w @auction-market/auth-tools && npm run build -w chat

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY package.json ./
COPY packages/auth-tools/package.json ./packages/auth-tools/
COPY services/chat/package.json ./services/chat/
RUN npm install -w @auction-market/auth-tools -w chat --omit=dev

COPY --from=build /app/packages/auth-tools/dist ./packages/auth-tools/dist
COPY --from=build /app/services/chat/dist ./services/chat/dist

WORKDIR /app/services/chat
EXPOSE 3000
CMD ["npm", "run", "start"]
