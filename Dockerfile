FROM node:20-alpine

WORKDIR /app

COPY package.json ./package.json
COPY server.mjs ./server.mjs

ENV NODE_ENV=production

ENTRYPOINT ["node", "/app/server.mjs"]