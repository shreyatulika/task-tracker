FROM node:22-alpine

WORKDIR /app
COPY package.json ./
COPY server ./server
COPY public ./public

EXPOSE 5050
CMD ["node", "server/server.js"]
